import type { Bed, Invoice, InvoiceLine, Stay } from '@/core/types'
import { simulateLatency } from '@/core/api/client'
import { newId, nextNumber } from '@/core/api/mockDb'
import { getCurrentActor } from '@/core/auth/actor'
import { requirePermission } from '@/core/auth/guard'
import { requireModule } from '@/core/modules/moduleService'
import { db } from '@/mocks/db'
import { recordAudit } from '@/mocks/audit'

export type BedRow = Bed & { stay?: Stay }
const stayDays = (s: Stay) => Math.max(1, Math.ceil((Date.now() - new Date(s.admittedAt ?? s.requestedAt).getTime()) / 86_400_000))

// Service simulé. Plus tard : /api/beds/, /api/stays/ (+ actions install, order-discharge, discharge)
export const hospitalizationService = {
  async listBeds(): Promise<BedRow[]> {
    const active = db.stays.all().filter((s) => s.status === 'active')
    return simulateLatency(db.beds.all().map((b) => ({ ...b, stay: active.find((s) => s.bedId === b.id) })), 200)
  },
  listStays: (): Promise<Stay[]> => simulateLatency(db.stays.all().sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))),

  async install({ stayId, bedId }: { stayId: string; bedId: string }): Promise<Stay> {
    requirePermission('hospitalization:manage'); requireModule('hospitalization')
    const stay = db.stays.get(stayId)
    const bed = db.beds.get(bedId)
    if (!stay || stay.status !== 'requested') throw new Error('Demande d’hospitalisation introuvable ou déjà traitée.')
    if (!bed) throw new Error('Lit introuvable.')
    if (bed.ward !== stay.ward) throw new Error(`Ce lit appartient au service ${bed.ward}, la demande concerne ${stay.ward}.`)
    if (db.stays.all().some((s) => s.status === 'active' && s.bedId === bedId)) throw new Error('Ce lit est déjà occupé.')
    recordAudit('update', 'hospitalization', `${stay.patientName} installé(e) au lit ${bed.label}`)
    return simulateLatency(db.stays.update(stayId, { status: 'active', bedId, admittedAt: new Date().toISOString() }), 300)
  },

  async cancelRequest(stayId: string): Promise<void> {
    requirePermission('hospitalization:order')
    const stay = db.stays.get(stayId)
    if (!stay || stay.status !== 'requested') throw new Error('Seule une demande en attente peut être annulée.')
    db.stays.update(stayId, { status: 'cancelled' })
    recordAudit('delete', 'hospitalization', `Demande ${stay.number} annulée`)
    await simulateLatency(null, 200)
  },

  async orderDischarge(stayId: string): Promise<Stay> {
    requirePermission('hospitalization:order')
    const stay = db.stays.get(stayId)
    if (!stay || stay.status !== 'active') throw new Error('Ce séjour n’est pas en cours.')
    if (stay.dischargeOrderedBy) throw new Error('La sortie est déjà ordonnée.')
    recordAudit('update', 'hospitalization', `Sortie ordonnée pour ${stay.patientName}`)
    return simulateLatency(db.stays.update(stayId, { dischargeOrderedBy: getCurrentActor()?.fullName, dischargeOrderedAt: new Date().toISOString() }), 250)
  },

  /** Sortie effective (infirmier) : possible seulement après l'ordre du médecin ; génère la facture du séjour. */
  async discharge(stayId: string): Promise<Invoice> {
    requirePermission('hospitalization:manage'); requireModule('hospitalization')
    const stay = db.stays.get(stayId)
    if (!stay || stay.status !== 'active') throw new Error('Ce séjour n’est pas en cours.')
    if (!stay.dischargeOrderedBy) throw new Error('Le médecin doit d’abord ordonner la sortie.')
    const bed = db.beds.get(stay.bedId ?? '')
    const days = stayDays(stay)
    const cares = db.careRecords.all().filter((c) => c.stayId === stayId && c.kind === 'care' && !c.billed)
    const lines: InvoiceLine[] = [{ label: `Hospitalisation ${stay.ward} (lit ${bed?.label ?? '?'})`, quantity: days, unitPrice: bed?.dailyRate ?? 0 }]
    const grouped = new Map<string, { qty: number; price: number }>()
    cares.forEach((c) => { const g = grouped.get(c.careLabel ?? '') ?? { qty: 0, price: c.price ?? 0 }; g.qty++; grouped.set(c.careLabel ?? '', g) })
    grouped.forEach((g, label) => lines.push({ label: `Soin : ${label}`, quantity: g.qty, unitPrice: g.price }))
    const invoice = db.invoices.insert({
      id: newId('f'), number: nextNumber(`FAC-${new Date().getFullYear()}`, db.invoices.all().map((i) => i.number)), patientId: stay.patientId, patientName: stay.patientName,
      issuedAt: new Date().toISOString(), lines, total: lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0), amountPaid: 0, status: 'issued',
    })
    cares.forEach((c) => db.careRecords.update(c.id, { billed: true }))
    db.stays.update(stayId, { status: 'discharged', dischargedAt: new Date().toISOString(), invoiceId: invoice.id })
    recordAudit('update', 'hospitalization', `Sortie de ${stay.patientName} (${stay.number})`)
    return simulateLatency(invoice, 350)
  },
}
