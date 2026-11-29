import { simulateLatency } from '@/core/api/client'
import { isModuleEnabledSync } from '@/core/modules/moduleService'
import { db } from '@/mocks/db'

export interface Report {
  days: number
  revenue: number
  receivables: number
  collectionRate: number
  consultations: number
  admissions: number
  byDoctor: { label: string; value: number }[]
  byService: { label: string; value: number }[]
  occupancy?: { used: number; total: number }
  labOrders?: number
  imagingOrders?: number
  emergencies?: number
  purchases?: number
  stockAlerts: number
}

/** Indicateurs de pilotage, uniquement pour les services activés. Plus tard : /api/reports/summary/?days= */
export const reportService = {
  async summary(days: number): Promise<Report> {
    const since = Date.now() - days * 86_400_000
    const inRange = (iso: string) => new Date(iso).getTime() >= since
    const invoices = db.invoices.all().filter((i) => i.status !== 'cancelled' && inRange(i.issuedAt))
    const billed = invoices.reduce((s, i) => s + i.total, 0)
    const revenue = db.payments.all().filter((p) => inRange(p.paidAt)).reduce((s, p) => s + p.amount, 0)
    const consultations = db.consultations.all().filter((c) => inRange(c.date))
    const count = (items: string[]) => [...items.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map<string, number>())].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value)
    const apps = db.appointments.all()
    const report: Report = {
      days, revenue, receivables: db.invoices.all().filter((i) => i.status === 'issued' || i.status === 'partiallyPaid').reduce((s, i) => s + i.total - i.amountPaid, 0),
      collectionRate: billed === 0 ? 100 : Math.round((invoices.reduce((s, i) => s + i.amountPaid, 0) / billed) * 100),
      consultations: consultations.length, admissions: db.admissions.all().filter((a) => inRange(a.arrivedAt)).length,
      byDoctor: count(consultations.map((c) => c.doctorName)),
      byService: count(consultations.map((c) => apps.find((a) => a.id === c.appointmentId)?.service ?? 'Médecine générale')),
      stockAlerts: db.products.all().filter((p) => p.stockQuantity < p.minimumThreshold).length,
    }
    if (isModuleEnabledSync('hospitalization')) report.occupancy = { used: db.stays.all().filter((s) => s.status === 'active').length, total: db.beds.all().length }
    if (isModuleEnabledSync('laboratory')) report.labOrders = db.examOrders.all().filter((o) => o.kind === 'lab' && inRange(o.requestedAt)).length
    if (isModuleEnabledSync('imaging')) report.imagingOrders = db.examOrders.all().filter((o) => o.kind === 'imaging' && inRange(o.requestedAt)).length
    if (isModuleEnabledSync('emergency')) report.emergencies = db.emergencyCases.all().filter((c) => inRange(c.arrivedAt)).length
    if (isModuleEnabledSync('procurement')) report.purchases = db.purchaseOrders.all().filter((o) => o.status !== 'cancelled' && inRange(o.createdAt)).reduce((s, o) => s + o.receptions.reduce((t, r) => t + r.amount, 0), 0)
    return simulateLatency(report, 250)
  },
}
