import type { Prescription } from '@/core/types'
import { simulateLatency } from '@/core/api/client'
import { getCurrentActor } from '@/core/auth/actor'
import { requirePermission } from '@/core/auth/guard'
import { requireModule } from '@/core/modules/moduleService'
import { db } from '@/mocks/db'
import { recordAudit } from '@/mocks/audit'
import { assertNoOpenInventory, moveStock } from '@/modules/stocks/services/stockService'

export type PrescriptionRow = Prescription & { invoicePaid: boolean; invoiceCancelled: boolean }

// Services simulés. Plus tard : /api/prescriptions/ (+ action dispense)
export const pharmacyService = {
  async listPrescriptions(): Promise<PrescriptionRow[]> {
    const invoices = db.invoices.all()
    const items = db.prescriptions.all().map((p) => {
      const invoice = invoices.find((i) => i.id === p.invoiceId)
      return { ...p, invoicePaid: invoice?.status === 'paid', invoiceCancelled: invoice?.status === 'cancelled' }
    })
    return simulateLatency(items.sort((a, b) => b.issuedAt.localeCompare(a.issuedAt)))
  },

  /** Délivre une ordonnance payée : décrémente les stocks et trace chaque sortie. */
  async dispense(id: string): Promise<Prescription> {
    requirePermission('pharmacy:manage')
    requireModule('pharmacy')
    assertNoOpenInventory()
    const prescription = db.prescriptions.get(id)
    if (!prescription || prescription.status !== 'pending') throw new Error('Ordonnance introuvable ou déjà délivrée.')
    if (db.invoices.get(prescription.invoiceId)?.status !== 'paid') throw new Error('La facture de cette ordonnance n’est pas encore réglée.')
    const products = db.products.all()
    for (const line of prescription.lines) {
      const product = products.find((p) => p.id === line.productId)
      if (!product || product.stockQuantity < line.quantity) throw new Error(`Stock insuffisant pour ${line.productName} (${product?.stockQuantity ?? 0} disponible).`)
    }
    prescription.lines.forEach((l) => moveStock(l.productId, 'out', -l.quantity, `Dispensation ${prescription.number}`))
    const updated = db.prescriptions.update(id, { status: 'dispensed', dispensedAt: new Date().toISOString(), dispensedBy: getCurrentActor()?.fullName ?? 'Système' })
    recordAudit('update', 'pharmacy', `Ordonnance ${prescription.number} délivrée`)
    return simulateLatency(updated, 350)
  },
}
