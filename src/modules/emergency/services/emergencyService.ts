import type { EmergencyCase, EmergencyOutcome, Invoice, InvoiceLine, TriageLevel, Vitals } from '@/core/types'
import { simulateLatency } from '@/core/api/client'
import { newId, nextNumber } from '@/core/api/mockDb'
import { getCurrentActor } from '@/core/auth/actor'
import { requirePermission } from '@/core/auth/guard'
import { requireModule } from '@/core/modules/moduleService'
import { db } from '@/mocks/db'
import { recordAudit } from '@/mocks/audit'
import { EMERGENCY_FEES, WARDS } from '@/modules/exams/catalog'

export interface CloseCaseInput { id: string; diagnosis: string; outcome: EmergencyOutcome; ward?: string; reason?: string; destination?: string }

// Service simulé. Plus tard : /api/emergency-cases/ (+ actions take-charge, close)
export const emergencyService = {
  list(): Promise<EmergencyCase[]> {
    const order = (c: EmergencyCase) => (c.status === 'closed' ? 1 : 0)
    return simulateLatency(db.emergencyCases.all().sort((a, b) => order(a) - order(b) || a.triage - b.triage || a.arrivedAt.localeCompare(b.arrivedAt)))
  },

  async register(input: { patientId: string; triage: TriageLevel; complaint: string; vitals?: Vitals }): Promise<EmergencyCase> {
    requirePermission('emergency:manage'); requireModule('emergency')
    const patient = db.patients.get(input.patientId)
    if (!patient || patient.status !== 'active') throw new Error('Patient introuvable ou archivé.')
    if (!input.complaint.trim()) throw new Error('Le motif d’arrivée est obligatoire.')
    if (![1, 2, 3, 4].includes(input.triage)) throw new Error('Niveau de tri invalide.')
    if (db.emergencyCases.all().some((c) => c.patientId === patient.id && c.status !== 'closed')) throw new Error('Ce patient est déjà pris en charge aux urgences.')
    const c = db.emergencyCases.insert({
      id: newId('er'), number: nextNumber(`URG-${new Date().getFullYear()}`, db.emergencyCases.all().map((x) => x.number)), patientId: patient.id,
      patientName: `${patient.lastName.toUpperCase()} ${patient.firstName}`, arrivedAt: new Date().toISOString(), triage: input.triage,
      complaint: input.complaint.trim(), vitals: input.vitals, status: 'waiting', registeredBy: getCurrentActor()?.fullName ?? '',
    })
    recordAudit('create', 'emergency', `${c.number} : ${c.patientName} (niveau ${c.triage})`)
    return simulateLatency(c, 300)
  },

  async takeCharge(id: string): Promise<EmergencyCase> {
    requirePermission('emergency:decide'); requireModule('emergency')
    const c = db.emergencyCases.get(id)
    if (!c || c.status !== 'waiting') throw new Error('Ce patient n’est plus en attente.')
    recordAudit('update', 'emergency', `${c.number} pris en charge`)
    return simulateLatency(db.emergencyCases.update(id, { status: 'inCare', assignedDoctor: getCurrentActor()?.fullName }), 250)
  },

  /** Clôture et orientation : génère la facture (forfait + soins) et, si besoin, une demande d'hospitalisation. */
  async close(input: CloseCaseInput): Promise<Invoice> {
    requirePermission('emergency:decide'); requireModule('emergency')
    const c = db.emergencyCases.get(input.id)
    if (!c || c.status !== 'inCare') throw new Error('Le patient doit être pris en charge avant d’être orienté.')
    if (c.assignedDoctor !== getCurrentActor()?.fullName) throw new Error('Seul le médecin qui a pris en charge ce patient peut le clôturer.')
    if (!input.diagnosis.trim()) throw new Error('Le diagnostic est obligatoire.')
    let stayId: string | undefined
    if (input.outcome === 'hospitalized') {
      requireModule('hospitalization')
      if (!WARDS.some((w) => w.name === input.ward)) throw new Error('Choisissez le service d’hospitalisation.')
      if (db.stays.all().some((s) => s.patientId === c.patientId && (s.status === 'active' || s.status === 'requested'))) throw new Error('Ce patient est déjà hospitalisé ou en attente d’un lit.')
      stayId = db.stays.insert({
        id: newId('st'), number: nextNumber(`SEJ-${new Date().getFullYear()}`, db.stays.all().map((s) => s.number)), patientId: c.patientId, patientName: c.patientName,
        doctorName: c.assignedDoctor ?? '', ward: input.ward as string, reason: input.reason?.trim() || input.diagnosis.trim(), source: 'emergency', requestedAt: new Date().toISOString(), status: 'requested',
      }).id
    }
    if (input.outcome === 'transferred' && !input.destination?.trim()) throw new Error('Indiquez l’établissement de destination.')
    const cares = db.careRecords.all().filter((r) => r.emergencyId === c.id && r.kind === 'care' && !r.billed)
    const lines: InvoiceLine[] = [{ label: `Forfait urgences (niveau ${c.triage})`, quantity: 1, unitPrice: EMERGENCY_FEES[c.triage] }, ...cares.map((r) => ({ label: `Soin : ${r.careLabel}`, quantity: 1, unitPrice: r.price ?? 0 }))]
    const invoice = db.invoices.insert({
      id: newId('f'), number: nextNumber(`FAC-${new Date().getFullYear()}`, db.invoices.all().map((i) => i.number)), patientId: c.patientId, patientName: c.patientName,
      issuedAt: new Date().toISOString(), lines, total: lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0), amountPaid: 0, status: 'issued',
    })
    cares.forEach((r) => db.careRecords.update(r.id, { billed: true }))
    db.emergencyCases.update(c.id, { status: 'closed', diagnosis: input.diagnosis.trim(), outcome: input.outcome, destination: input.destination?.trim(), closedAt: new Date().toISOString(), invoiceId: invoice.id, stayId })
    recordAudit('update', 'emergency', `${c.number} clôturé (${input.outcome})`)
    return simulateLatency(invoice, 350)
  },
}
