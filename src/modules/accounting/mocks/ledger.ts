import type { LedgerEntry } from '@/core/types'
import { daysFromNow } from '@/lib/format'

const e = (i: number, days: number, accountCode: string, accountLabel: string, description: string, debit: number, credit: number): LedgerEntry =>
  ({ id: `l${i}`, date: daysFromNow(days, 12), accountCode, accountLabel, description, debit, credit, source: 'journal' })

export const MOCK_LEDGER: LedgerEntry[] = [
  e(5, -2, '601', 'Achats de marchandises', 'Réception médicaments', 185000, 0),
  e(6, -2, '401', 'Fournisseurs', 'Réception médicaments', 0, 185000),
  e(7, -3, '661', 'Charges de personnel', 'Primes du mois', 90000, 0),
  e(8, -3, '521', 'Banque', 'Primes du mois', 0, 90000),
]
