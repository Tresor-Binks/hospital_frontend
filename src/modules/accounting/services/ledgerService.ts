import type { LedgerEntry, PaymentMethod } from '@/core/types'
import { simulateLatency } from '@/core/api/client'
import { newId } from '@/core/api/mockDb'
import { requirePermission } from '@/core/auth/guard'
import { db } from '@/mocks/db'
import { recordAudit } from '@/mocks/audit'

/** Plan comptable simplifié proposé pour les écritures manuelles. */
export const ACCOUNTS = [
  { code: '401', label: 'Fournisseurs' }, { code: '411', label: 'Clients et assureurs' },
  { code: '521', label: 'Banque' }, { code: '571', label: 'Caisse' }, { code: '575', label: 'Mobile money' },
  { code: '601', label: 'Achats de marchandises' }, { code: '661', label: 'Charges de personnel' },
  { code: '706', label: 'Prestations de services' },
]
const accountLabel = (code: string) => ACCOUNTS.find((a) => a.code === code)?.label ?? code

const PAYMENT_ACCOUNT: Record<PaymentMethod, string> = { cash: '571', mobileMoney: '575', card: '521', insurance: '411' }

export interface NewJournalEntryInput { date: string; description: string; debitAccount: string; creditAccount: string; amount: number }

// Service simulé. Plus tard : /api/accounting/entries/ (écritures de paiement générées par le serveur)
export const ledgerService = {
  /** Journal = écritures saisies + écritures générées automatiquement par les encaissements. */
  async list(): Promise<LedgerEntry[]> {
    const fromPayments = db.payments.all().flatMap((p): LedgerEntry[] => {
      const account = PAYMENT_ACCOUNT[p.method]
      const base = { date: p.paidAt, description: `Encaissement ${p.invoiceNumber}`, source: 'payment' as const }
      return [
        { ...base, id: `${p.id}-d`, accountCode: account, accountLabel: accountLabel(account), debit: p.amount, credit: 0 },
        { ...base, id: `${p.id}-c`, accountCode: '706', accountLabel: accountLabel('706'), debit: 0, credit: p.amount },
      ]
    })
    const fromPurchases = db.purchaseOrders.all().flatMap((o): LedgerEntry[] => {
      const rows: LedgerEntry[] = o.receptions.flatMap((r, i): LedgerEntry[] => {
        const base = { date: r.date, description: `Réception ${o.number} (${o.supplierName})`, source: 'payment' as const }
        return [{ ...base, id: `${o.id}-r${i}-d`, accountCode: '601', accountLabel: accountLabel('601'), debit: r.amount, credit: 0 }, { ...base, id: `${o.id}-r${i}-c`, accountCode: '401', accountLabel: accountLabel('401'), debit: 0, credit: r.amount }]
      })
      if (o.status === 'paid' && o.paidAt) {
        const amount = o.receptions.reduce((s, r) => s + r.amount, 0)
        const account = o.paymentAccount ?? '521'
        const base = { date: o.paidAt, description: `Règlement ${o.number} (${o.supplierName})`, source: 'payment' as const }
        rows.push({ ...base, id: `${o.id}-p-d`, accountCode: '401', accountLabel: accountLabel('401'), debit: amount, credit: 0 }, { ...base, id: `${o.id}-p-c`, accountCode: account, accountLabel: accountLabel(account), debit: 0, credit: amount })
      }
      return rows
    })
    return simulateLatency([...db.journal.all(), ...fromPayments, ...fromPurchases].sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id)))
  },

  /** Écriture en partie double : un débit et un crédit de même montant. */
  async createEntry(input: NewJournalEntryInput): Promise<void> {
    requirePermission('accounting:manage')
    if (!input.description.trim()) throw new Error('Le libellé est obligatoire.')
    if (input.debitAccount === input.creditAccount) throw new Error('Les comptes débité et crédité doivent être différents.')
    if (!Number.isFinite(input.amount) || input.amount <= 0) throw new Error('Le montant doit être supérieur à zéro.')
    const date = new Date(input.date)
    if (Number.isNaN(date.getTime())) throw new Error('Date invalide.')
    const base = { date: date.toISOString(), description: input.description.trim(), source: 'manual' as const }
    db.journal.insert({ ...base, id: newId('lc'), accountCode: input.creditAccount, accountLabel: accountLabel(input.creditAccount), debit: 0, credit: input.amount })
    db.journal.insert({ ...base, id: newId('ld'), accountCode: input.debitAccount, accountLabel: accountLabel(input.debitAccount), debit: input.amount, credit: 0 })
    recordAudit('create', 'accounting', `Écriture : ${input.description.trim()} (${input.amount} FCFA)`)
    await simulateLatency(null, 300)
  },
}
