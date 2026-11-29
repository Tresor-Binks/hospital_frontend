import type { Invoice, InvoiceLine, InvoiceStatus } from '@/core/types'
import { patientRef } from '@/mocks/shared'
import { daysFromNow } from '@/lib/format'

export const line = (label: string, quantity: number, unitPrice: number): InvoiceLine => ({ label, quantity, unitPrice })
export const sumLines = (lines: InvoiceLine[]) => lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0)

type Seed = { id: string; n: number; patient: number; lines: InvoiceLine[]; days: number; status: InvoiceStatus; paid: number; consultationId?: string; cancelReason?: string }
const seeds: Seed[] = [
  { id: 'f1', n: 101, patient: 4, lines: [line('Consultation Médecine générale', 1, 10000), line('Paracétamol 500 mg', 2, 1200), line('Amoxicilline 500 mg', 1, 3500), line('Radiographie du thorax', 1, 15000)], days: -1, status: 'paid', paid: 30900, consultationId: 'c2' },
  { id: 'f2', n: 102, patient: 6, lines: [line('Consultation Cardiologie', 1, 15000), line('Amlodipine 5 mg', 2, 2600), line('Radiographie du thorax', 1, 15000)], days: -1, status: 'issued', paid: 0, consultationId: 'c3' },
  { id: 'f3', n: 103, patient: 1, lines: [line('Consultation Pédiatrie', 1, 10000)], days: -2, status: 'paid', paid: 10000, consultationId: 'c4' },
  { id: 'f4', n: 104, patient: 3, lines: [line('Consultation Cardiologie', 1, 15000), line('Métformine 850 mg', 3, 2200), line('Glycémie à jeun', 1, 3500)], days: -3, status: 'paid', paid: 25100, consultationId: 'c6' },
  { id: 'f5', n: 105, patient: 9, lines: [line('Consultation Pédiatrie', 1, 10000), line('Hémoglobine', 1, 4000), line('Test de diagnostic rapide du paludisme', 1, 3000)], days: -3, status: 'paid', paid: 17000, consultationId: 'c5' },
  { id: 'f6', n: 106, patient: 7, lines: [line('Consultation Médecine générale', 1, 10000)], days: -4, status: 'partiallyPaid', paid: 5000, consultationId: 'c7' },
  { id: 'f8', n: 108, patient: 8, lines: [line('Forfait urgences (niveau 3)', 1, 15000)], days: -2, status: 'issued', paid: 0 },
  { id: 'f7', n: 107, patient: 2, lines: [line('Bilan sanguin', 1, 18000)], days: -6, status: 'cancelled', paid: 0, cancelReason: 'Saisie en double' },
]

export const MOCK_INVOICES: Invoice[] = seeds.map((s) => ({
  id: s.id,
  number: `FAC-2026-${String(s.n).padStart(4, '0')}`,
  ...patientRef(s.patient),
  issuedAt: daysFromNow(s.days, 10),
  lines: s.lines,
  total: sumLines(s.lines),
  amountPaid: s.paid,
  status: s.status,
  consultationId: s.consultationId,
  cancelReason: s.cancelReason,
}))
