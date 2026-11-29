import type { CashSession, Invoice, Payment, PaymentMethod } from '@/core/types'
import { simulateLatency } from '@/core/api/client'
import { newId } from '@/core/api/mockDb'
import { getCurrentActor } from '@/core/auth/actor'
import { requirePermission } from '@/core/auth/guard'
import { db } from '@/mocks/db'
import { recordAudit } from '@/mocks/audit'
import { cashierScope } from '@/mocks/scope'

export interface CollectInput { invoiceId: string; amount: number; method: PaymentMethod }

const openSessionOf = (name: string) => db.cashSessions.all().find((s) => s.status === 'open' && s.cashierName === name) ?? null

// Service simulé. Plus tard : /api/cash-sessions/ (+ open, close) et /api/payments/
export const cashierService = {
  /** Session ouverte du caissier connecté (null s'il doit d'abord ouvrir sa caisse). */
  async currentSession(): Promise<CashSession | null> {
    const actor = getCurrentActor()
    return simulateLatency(actor ? openSessionOf(actor.fullName) : null, 200)
  },

  async listSessions(): Promise<CashSession[]> {
    const own = cashierScope()
    const items = db.cashSessions.all().filter((s) => !own || s.cashierName === own)
    return simulateLatency(items.sort((a, b) => b.openedAt.localeCompare(a.openedAt)))
  },

  async listPayments(): Promise<Payment[]> {
    const own = cashierScope()
    const items = db.payments.all().filter((p) => !own || p.cashierName === own)
    return simulateLatency(items.sort((a, b) => b.paidAt.localeCompare(a.paidAt)))
  },

  /** Factures qui attendent un encaissement. */
  async listUnpaidInvoices(): Promise<Invoice[]> {
    const items = db.invoices.all().filter((i) => i.status === 'issued' || i.status === 'partiallyPaid')
    return simulateLatency(items.sort((a, b) => a.issuedAt.localeCompare(b.issuedAt)))
  },

  async openSession(openingBalance: number): Promise<CashSession> {
    requirePermission('cashier:manage')
    const actor = getCurrentActor()
    if (!actor) throw new Error('Utilisateur non identifié.')
    if (openSessionOf(actor.fullName)) throw new Error('Une session de caisse est déjà ouverte.')
    if (!Number.isFinite(openingBalance) || openingBalance < 0) throw new Error('Fond de caisse invalide.')
    const session = db.cashSessions.insert({
      id: newId('s'), cashierName: actor.fullName, openedAt: new Date().toISOString(),
      openingBalance, expectedBalance: openingBalance, status: 'open',
    })
    recordAudit('create', 'cashier', `Ouverture de caisse (fond : ${openingBalance} FCFA)`)
    return simulateLatency(session, 300)
  },

  async closeSession({ id, countedCash }: { id: string; countedCash: number }): Promise<CashSession> {
    requirePermission('cashier:manage')
    const session = db.cashSessions.get(id)
    if (!session || session.status !== 'open') throw new Error('Session introuvable ou déjà clôturée.')
    if (!Number.isFinite(countedCash) || countedCash < 0) throw new Error('Montant compté invalide.')
    const closed = db.cashSessions.update(id, { status: 'closed', closedAt: new Date().toISOString(), closingBalance: countedCash })
    const gap = countedCash - session.expectedBalance
    recordAudit('update', 'cashier', `Clôture de caisse (écart : ${gap} FCFA)`)
    return simulateLatency(closed, 300)
  },

  /** Enregistre un paiement : met à jour la facture, la caisse (espèces) et le journal comptable. */
  async collect(input: CollectInput): Promise<Payment> {
    requirePermission('cashier:manage')
    const actor = getCurrentActor()
    const session = actor ? openSessionOf(actor.fullName) : null
    if (!actor || !session) throw new Error('Ouvrez votre caisse avant d’encaisser.')
    const invoice = db.invoices.get(input.invoiceId)
    if (!invoice || invoice.status === 'cancelled' || invoice.status === 'paid') throw new Error('Cette facture ne peut pas être encaissée.')
    const balance = invoice.total - invoice.amountPaid
    if (!Number.isFinite(input.amount) || input.amount <= 0) throw new Error('Montant invalide.')
    if (input.amount > balance) throw new Error('Le montant dépasse le reste à payer.')

    const paid = invoice.amountPaid + input.amount
    db.invoices.update(invoice.id, { amountPaid: paid, status: paid >= invoice.total ? 'paid' : 'partiallyPaid' })
    if (input.method === 'cash') db.cashSessions.update(session.id, { expectedBalance: session.expectedBalance + input.amount })
    const payment = db.payments.insert({
      id: newId('y'), invoiceId: invoice.id, invoiceNumber: invoice.number, patientName: invoice.patientName,
      amount: input.amount, method: input.method, paidAt: new Date().toISOString(),
      cashierName: actor.fullName, cashSessionId: session.id,
    })
    recordAudit('create', 'cashier', `Paiement ${input.amount} FCFA — ${invoice.number}`)
    return simulateLatency(payment, 350)
  },
}
