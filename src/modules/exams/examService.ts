import type { ExamKind, ExamOrder } from '@/core/types'
import { simulateLatency } from '@/core/api/client'
import { getCurrentActor } from '@/core/auth/actor'
import { requirePermission } from '@/core/auth/guard'
import { requireModule } from '@/core/modules/moduleService'
import { db } from '@/mocks/db'
import { recordAudit } from '@/mocks/audit'
import { doctorScope } from '@/mocks/scope'
import { findTest } from './catalog'

export type ExamRow = ExamOrder & { invoicePaid: boolean; invoiceCancelled: boolean }
const MODULE = { lab: 'laboratory', imaging: 'imaging' } as const

function withInvoice(orders: ExamOrder[]): ExamRow[] {
  const invoices = db.invoices.all()
  return orders.map((o) => {
    const inv = invoices.find((i) => i.id === o.invoiceId)
    return { ...o, invoicePaid: !o.invoiceId || inv?.status === 'paid', invoiceCancelled: inv?.status === 'cancelled' }
  })
}
const guard = (id: string) => {
  const order = db.examOrders.get(id)
  if (!order) throw new Error('Demande d’examen introuvable.')
  requirePermission(`${MODULE[order.kind]}:manage`)
  requireModule(MODULE[order.kind])
  return order
}

// Service simulé. Plus tard : /api/exam-orders/?kind=lab|imaging (+ actions start, complete)
export const examService = {
  /** Un médecin ne voit que les examens qu'il a prescrits. */
  list(kind: ExamKind): Promise<ExamRow[]> {
    const doctor = doctorScope()
    const items = db.examOrders.all().filter((o) => o.kind === kind && (!doctor || o.doctorName === doctor))
    return simulateLatency(withInvoice(items.sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))))
  },
  /** Examens terminés d'un patient (continuité des soins). */
  listCompletedForPatient(patientId: string): Promise<ExamRow[]> {
    return simulateLatency(withInvoice(db.examOrders.all().filter((o) => o.patientId === patientId && o.status === 'completed').sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))), 150)
  },

  async start(id: string): Promise<ExamOrder> {
    const order = guard(id)
    if (order.status !== 'requested') throw new Error('Cet examen est déjà démarré.')
    const row = withInvoice([order])[0]
    if (row.invoiceCancelled) throw new Error('La facture de cet examen a été annulée.')
    if (!row.invoicePaid) throw new Error('La facture de cet examen n’est pas encore réglée à la caisse.')
    recordAudit('update', MODULE[order.kind], `${order.number} démarré`)
    return simulateLatency(db.examOrders.update(id, { status: 'inProgress', startedAt: new Date().toISOString(), performedBy: getCurrentActor()?.fullName }), 250)
  },

  /** Laboratoire : un résultat par analyse. Imagerie : un compte rendu. */
  async complete({ id, results, report }: { id: string; results?: Record<string, string>; report?: string }): Promise<ExamOrder> {
    const order = guard(id)
    if (order.status !== 'inProgress') throw new Error('L’examen doit être démarré avant d’être validé.')
    let items = order.items
    if (order.kind === 'lab') {
      items = order.items.map((item) => {
        const value = (results?.[item.code] ?? '').trim()
        if (!value) throw new Error(`Résultat manquant : ${item.label}.`)
        const test = findTest(item.code)
        if (test?.qualitative) {
          if (!['Positif', 'Négatif'].includes(value)) throw new Error(`${item.label} : choisissez Positif ou Négatif.`)
          return { ...item, result: value, abnormal: value === 'Positif' }
        }
        const n = Number(value.replace(',', '.'))
        if (!Number.isFinite(n) || n < 0) throw new Error(`${item.label} : valeur numérique invalide.`)
        return { ...item, result: value, abnormal: test?.min !== undefined && test.max !== undefined ? n < test.min || n > test.max : false }
      })
    } else if (!report || report.trim().length < 10) throw new Error('Rédigez le compte rendu (10 caractères minimum).')
    recordAudit('update', MODULE[order.kind], `${order.number} validé`)
    return simulateLatency(db.examOrders.update(id, { items, report: report?.trim(), status: 'completed', completedAt: new Date().toISOString(), performedBy: getCurrentActor()?.fullName }), 300)
  },
}
