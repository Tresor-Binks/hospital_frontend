import { simulateLatency } from '@/core/api/client'
import { loadUsers } from '@/core/auth/userStore'
import { db } from '@/mocks/db'
import { doctorScope } from '@/mocks/scope'
import type { DashboardOverview } from '../types'

const dayKey = (iso: string) => new Date(iso).toDateString()
const METHOD_LABEL = { cash: 'Espèces', mobileMoney: 'Mobile money', card: 'Carte', insurance: 'Assurance' } as const

function lastSevenDays() {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (6 - i))
    return { key: d.toDateString(), label: d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '') }
  })
}

// Indicateurs calculés à partir des données partagées : ils bougent quand les autres profils agissent.
// Service simulé. Plus tard : GET /api/dashboard/overview/ (agrégats calculés par Django).
export const dashboardService = {
  async getOverview(): Promise<DashboardOverview> {
    const today = new Date().toDateString()
    const doctor = doctorScope()
    const appointments = db.appointments.all().filter((a) => !doctor || a.doctorName === doctor)
    const consultations = db.consultations.all().filter((c) => !doctor || c.doctorName === doctor)
    const invoices = db.invoices.all()
    const payments = db.payments.all()
    const unpaid = invoices.filter((i) => i.status === 'issued' || i.status === 'partiallyPaid')
    const prescriptions = db.prescriptions.all().filter((p) => p.status === 'pending')
    const isPaid = (invoiceId: string) => invoices.find((i) => i.id === invoiceId)?.status === 'paid'
    const days = lastSevenDays()

    const methodTotals = new Map<string, number>()
    payments.forEach((p) => methodTotals.set(METHOD_LABEL[p.method], (methodTotals.get(METHOD_LABEL[p.method]) ?? 0) + p.amount))

    const overview: DashboardOverview = {
      registeredPatients: db.patients.all().filter((p) => p.status === 'active').length,
      arrivalsToday: db.admissions.all().filter((a) => dayKey(a.arrivedAt) === today).length,
      appointmentsToday: appointments.filter((a) => dayKey(a.scheduledAt) === today && a.status !== 'cancelled').length,
      waitingNow: appointments.filter((a) => a.status === 'checkedIn').length,
      consultationsToday: consultations.filter((c) => dayKey(c.date) === today).length,
      collectedToday: payments.filter((p) => dayKey(p.paidAt) === today).reduce((s, p) => s + p.amount, 0),
      unpaidTotal: unpaid.reduce((s, i) => s + i.total - i.amountPaid, 0),
      unpaidCount: unpaid.length,
      lowStockProducts: db.products.all().filter((p) => p.stockQuantity < p.minimumThreshold).length,
      prescriptionsReady: prescriptions.filter((p) => isPaid(p.invoiceId)).length,
      prescriptionsAwaitingPayment: prescriptions.filter((p) => !isPaid(p.invoiceId)).length,
      auditToday: db.auditLog.all().filter((a) => dayKey(a.timestamp) === today).length,
      activeUsers: loadUsers().filter((u) => u.active).length,
      examsToProcess: db.examOrders.all().filter((o) => o.status !== 'completed' && (!doctor || o.doctorName === doctor)).length,
      bedsUsed: db.stays.all().filter((st) => st.status === 'active').length,
      bedsTotal: db.beds.all().length,
      stayRequests: db.stays.all().filter((st) => st.status === 'requested').length,
      emergenciesWaiting: db.emergencyCases.all().filter((c) => c.status === 'waiting').length,
      ordersOpen: db.purchaseOrders.all().filter((o) => o.status !== 'paid' && o.status !== 'cancelled').length,
      leavesPending: db.leaves.all().filter((l) => l.status === 'requested').length,
      consultationsByDay: days.map((d) => ({ label: d.label, value: consultations.filter((c) => dayKey(c.date) === d.key).length })),
      revenueByDay: days.map((d) => ({ label: d.label, value: payments.filter((p) => dayKey(p.paidAt) === d.key).reduce((s, p) => s + p.amount, 0) })),
      paymentMethods: [...methodTotals].map(([label, value]) => ({ label, value })),
    }
    return simulateLatency(overview, 250)
  },
}
