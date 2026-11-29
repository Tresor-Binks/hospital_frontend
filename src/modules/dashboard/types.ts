export interface ChartPoint { label: string; value: number }

export interface DashboardOverview {
  registeredPatients: number
  arrivalsToday: number
  appointmentsToday: number
  waitingNow: number
  consultationsToday: number
  collectedToday: number
  unpaidTotal: number
  unpaidCount: number
  lowStockProducts: number
  prescriptionsReady: number
  prescriptionsAwaitingPayment: number
  auditToday: number
  activeUsers: number
  examsToProcess: number
  bedsUsed: number
  bedsTotal: number
  stayRequests: number
  emergenciesWaiting: number
  ordersOpen: number
  leavesPending: number
  consultationsByDay: ChartPoint[]
  revenueByDay: ChartPoint[]
  paymentMethods: ChartPoint[]
}
