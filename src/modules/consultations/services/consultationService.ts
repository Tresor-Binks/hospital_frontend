import type { Consultation, Invoice, InvoiceLine, Prescription, Product } from '@/core/types'
import { simulateLatency } from '@/core/api/client'
import { newId, nextNumber } from '@/core/api/mockDb'
import { db } from '@/mocks/db'
import { recordAudit } from '@/mocks/audit'
import { doctorScope } from '@/mocks/scope'
import { CONSULTATION_FEES } from '@/mocks/shared'

export type ConsultationDraft = Partial<Pick<Consultation, 'reason' | 'vitals' | 'notes' | 'diagnosis' | 'acts' | 'prescriptionDraft'>>

/** Lignes de facture d'une consultation : tarif du service + actes + médicaments prescrits. */
export function buildInvoiceLines(c: Consultation, service: string): InvoiceLine[] {
  return [
    { label: `Consultation ${service}`, quantity: 1, unitPrice: CONSULTATION_FEES[service] ?? 10000 },
    ...(c.acts ?? []).map((a) => ({ label: a.label, quantity: 1, unitPrice: a.price })),
    ...(c.prescriptionDraft ?? []).map((l) => ({ label: l.productName, quantity: l.quantity, unitPrice: l.unitPrice })),
  ]
}
const total = (lines: InvoiceLine[]) => lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0)

// Service simulé. Plus tard : /api/consultations/ (+ actions start, save, complete)
export const consultationService = {
  list(): Promise<Consultation[]> {
    const doctor = doctorScope()
    const items = db.consultations.all().filter((c) => !doctor || c.doctorName === doctor)
    return simulateLatency(items.sort((a, b) => b.date.localeCompare(a.date)))
  },

  async get(id: string): Promise<Consultation> {
    const c = db.consultations.get(id)
    const doctor = doctorScope()
    if (!c || (doctor && c.doctorName !== doctor)) throw new Error('Consultation introuvable.')
    return simulateLatency(c, 200)
  },

  /** Consultations précédentes d'un patient (contexte pour le médecin). */
  async historyOf(patientId: string, excludeId: string): Promise<Consultation[]> {
    const items = db.consultations.all().filter((c) => c.patientId === patientId && c.id !== excludeId && c.status !== 'inProgress')
    return simulateLatency(items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5), 150)
  },

  /** Produits prescriptibles (hors consommables). */
  async listPrescribable(): Promise<Product[]> {
    return simulateLatency(db.products.all().filter((p) => p.category !== 'Consommable'), 150)
  },

  /** Appelle le patient : ouvre (ou reprend) la consultation liée au rendez-vous. */
  async start(appointmentId: string): Promise<Consultation> {
    const appointment = db.appointments.get(appointmentId)
    if (!appointment) throw new Error('Rendez-vous introuvable.')
    const existing = db.consultations.all().find((c) => c.appointmentId === appointmentId && c.status === 'inProgress')
    if (existing) return simulateLatency(existing, 200)
    if (appointment.status !== 'checkedIn') throw new Error('Ce patient n’est pas en salle d’attente.')
    const busy = db.consultations.all().find((c) => c.doctorName === appointment.doctorName && c.status === 'inProgress')
    if (busy) throw new Error(`Terminez d’abord la consultation de ${busy.patientName}.`)
    db.appointments.update(appointmentId, { status: 'inConsultation' })
    db.admissions.all().filter((a) => a.appointmentId === appointmentId).forEach((a) => db.admissions.update(a.id, { status: 'admitted' }))
    const consultation = db.consultations.insert({
      id: newId('c'), appointmentId, patientId: appointment.patientId, patientName: appointment.patientName,
      doctorName: appointment.doctorName, date: new Date().toISOString(), reason: appointment.reason ?? '', status: 'inProgress',
    })
    recordAudit('create', 'consultations', `Consultation de ${appointment.patientName}`)
    return simulateLatency(consultation, 250)
  },

  async saveDraft({ id, draft }: { id: string; draft: ConsultationDraft }): Promise<Consultation> {
    const current = db.consultations.get(id)
    if (!current || current.status !== 'inProgress') throw new Error('Cette consultation est terminée.')
    return simulateLatency(db.consultations.update(id, draft), 200)
  },

  /** Clôture : génère la facture (et l'ordonnance), libère le patient, met à jour l'admission. */
  async complete({ id, draft, followUp }: { id: string; draft: ConsultationDraft; followUp: boolean }): Promise<{ consultation: Consultation; invoice: Invoice; prescription?: Prescription }> {
    const current = db.consultations.get(id)
    if (!current || current.status !== 'inProgress') throw new Error('Cette consultation est déjà terminée.')
    const merged: Consultation = { ...current, ...draft }
    if (!merged.diagnosis?.trim()) throw new Error('Le diagnostic est obligatoire pour terminer la consultation.')
    if (!merged.reason.trim()) throw new Error('Le motif de la consultation est obligatoire.')
    const appointment = merged.appointmentId ? db.appointments.get(merged.appointmentId) : undefined
    const service = appointment?.service ?? 'Médecine générale'

    const lines = buildInvoiceLines(merged, service)
    const year = new Date().getFullYear()
    const invoice = db.invoices.insert({
      id: newId('f'), number: nextNumber(`FAC-${year}`, db.invoices.all().map((i) => i.number)),
      patientId: merged.patientId, patientName: merged.patientName, issuedAt: new Date().toISOString(),
      lines, total: total(lines), amountPaid: 0, status: 'issued', consultationId: id,
    })

    let prescription: Prescription | undefined
    if (merged.prescriptionDraft?.length) {
      prescription = db.prescriptions.insert({
        id: newId('pr'), number: nextNumber(`ORD-${year}`, db.prescriptions.all().map((p) => p.number)),
        consultationId: id, patientId: merged.patientId, patientName: merged.patientName, doctorName: merged.doctorName,
        issuedAt: new Date().toISOString(), lines: merged.prescriptionDraft, invoiceId: invoice.id, status: 'pending',
      })
    }
    const consultation = db.consultations.update(id, {
      ...draft, status: followUp ? 'followUp' : 'completed', invoiceId: invoice.id, prescriptionId: prescription?.id,
    })
    if (merged.appointmentId) {
      db.appointments.update(merged.appointmentId, { status: 'done' })
      db.admissions.all().filter((a) => a.appointmentId === merged.appointmentId).forEach((a) => db.admissions.update(a.id, { status: 'discharged' }))
    }
    recordAudit('update', 'consultations', `Consultation de ${merged.patientName} terminée`)
    return simulateLatency({ consultation, invoice, prescription }, 400)
  },
}
