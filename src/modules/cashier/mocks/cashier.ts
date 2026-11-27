import type { CashSession, Payment, PaymentMethod } from '@/core/types'
import { daysFromNow } from '@/lib/format'
import { MOCK_INVOICES } from '@/modules/billing/mocks/invoices'

const CASHIER = 'Rodrigue Makosso'
const inv = (id: string) => MOCK_INVOICES.find((i) => i.id === id)!

const pay = (id: string, invoiceId: string, method: PaymentMethod, days: number, hour: number, sessionId: string): Payment => ({
  id, invoiceId, invoiceNumber: inv(invoiceId).number, patientName: inv(invoiceId).patientName,
  amount: inv(invoiceId).amountPaid, method, paidAt: daysFromNow(days, hour, 15), cashierName: CASHIER, cashSessionId: sessionId,
})

export const MOCK_PAYMENTS: Payment[] = [
  pay('y1', 'f1', 'cash', -1, 10, 's2'),
  pay('y2', 'f3', 'mobileMoney', -2, 11, 's3'),
  pay('y3', 'f4', 'insurance', -3, 9, 's4'),
  pay('y4', 'f5', 'cash', -3, 15, 's4'),
  pay('y5', 'f6', 'cash', -4, 12, 's5'),
]

const session = (id: string, days: number, closingGap: number): CashSession => {
  const cash = MOCK_PAYMENTS.filter((p) => p.cashSessionId === id && p.method === 'cash').reduce((s, p) => s + p.amount, 0)
  const expected = 50000 + cash
  return {
    id, cashierName: CASHIER, openedAt: daysFromNow(days, 7, 30), closedAt: daysFromNow(days, 17, 10),
    openingBalance: 50000, expectedBalance: expected, closingBalance: expected + closingGap, status: 'closed',
  }
}

// Aucune session ouverte au départ : le caissier commence par l'ouverture de caisse.
export const MOCK_CASH_SESSIONS: CashSession[] = [session('s2', -1, 0), session('s3', -2, 0), session('s4', -3, -1500), session('s5', -4, 0)]
