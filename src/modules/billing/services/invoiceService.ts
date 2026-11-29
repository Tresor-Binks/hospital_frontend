import type { Invoice, InvoiceLine } from '@/core/types'
import { simulateLatency } from '@/core/api/client'
import { newId, nextNumber } from '@/core/api/mockDb'
import { requirePermission } from '@/core/auth/guard'
import { db } from '@/mocks/db'
import { recordAudit } from '@/mocks/audit'

export interface NewInvoiceInput { patientId: string; lines: InvoiceLine[] }

export const invoiceBalance = (i: Invoice) => (i.status === 'cancelled' ? 0 : i.total - i.amountPaid)

// Service simulé. Plus tard : /api/invoices/ (+ action cancel)
export const invoiceService = {
  list: (): Promise<Invoice[]> => simulateLatency(db.invoices.all().sort((a, b) => b.issuedAt.localeCompare(a.issuedAt))),

  async create(input: NewInvoiceInput): Promise<Invoice> {
    requirePermission('billing:manage')
    const patient = db.patients.get(input.patientId)
    if (!patient) throw new Error('Patient introuvable.')
    const lines = input.lines.filter((l) => l.label.trim())
    if (lines.length === 0) throw new Error('Ajoutez au moins une ligne à la facture.')
    if (lines.some((l) => l.quantity <= 0 || l.unitPrice < 0)) throw new Error('Quantité ou prix invalide.')
    const total = lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0)
    if (total <= 0) throw new Error('Le total de la facture doit être supérieur à zéro.')
    const invoice = db.invoices.insert({
      id: newId('f'), number: nextNumber(`FAC-${new Date().getFullYear()}`, db.invoices.all().map((i) => i.number)),
      patientId: patient.id, patientName: `${patient.lastName.toUpperCase()} ${patient.firstName}`,
      issuedAt: new Date().toISOString(), lines, total, amountPaid: 0, status: 'issued',
    })
    recordAudit('create', 'billing', `Facture ${invoice.number}`)
    return simulateLatency(invoice, 300)
  },

  async cancel({ id, reason }: { id: string; reason: string }): Promise<Invoice> {
    requirePermission('billing:manage')
    const invoice = db.invoices.get(id)
    if (!invoice) throw new Error('Facture introuvable.')
    if (invoice.status === 'cancelled') throw new Error('Cette facture est déjà annulée.')
    if (invoice.amountPaid > 0) throw new Error('Une facture déjà encaissée (même en partie) ne peut pas être annulée.')
    if (!reason.trim()) throw new Error('Indiquez le motif de l’annulation.')
    const updated = db.invoices.update(id, { status: 'cancelled', cancelReason: reason.trim() })
    recordAudit('delete', 'billing', `Facture ${invoice.number} annulée (${reason.trim()})`)
    return simulateLatency(updated, 250)
  },
}
