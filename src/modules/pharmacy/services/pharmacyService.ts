import type { Prescription, Product, StockMovement } from '@/core/types'
import { simulateLatency } from '@/core/api/client'
import { newId } from '@/core/api/mockDb'
import { getCurrentActor } from '@/core/auth/actor'
import { db } from '@/mocks/db'
import { recordAudit } from '@/mocks/audit'

export type StockLevel = 'out' | 'low' | 'ok'
export const stockLevel = (p: Product): StockLevel =>
  p.stockQuantity === 0 ? 'out' : p.stockQuantity < p.minimumThreshold ? 'low' : 'ok'

export type NewProductInput = Omit<Product, 'id' | 'stockQuantity'> & { initialStock: number }
export interface StockEntryInput { productId: string; type: 'in' | 'adjustment'; quantity: number; reason: string }

const operator = () => getCurrentActor()?.fullName ?? 'Système'

// Services simulés. Plus tard : /api/products/, /api/stock-movements/, /api/prescriptions/ (+ action dispense)
export const pharmacyService = {
  listProducts: (): Promise<Product[]> => simulateLatency(db.products.all()),
  listMovements: (): Promise<StockMovement[]> => simulateLatency(db.stockMovements.all().sort((a, b) => b.date.localeCompare(a.date))),

  async listPrescriptions(): Promise<(Prescription & { invoicePaid: boolean; invoiceCancelled: boolean })[]> {
    const invoices = db.invoices.all()
    const items = db.prescriptions.all().map((p) => {
      const invoice = invoices.find((i) => i.id === p.invoiceId)
      return { ...p, invoicePaid: invoice?.status === 'paid', invoiceCancelled: invoice?.status === 'cancelled' }
    })
    return simulateLatency(items.sort((a, b) => b.issuedAt.localeCompare(a.issuedAt)))
  },

  async createProduct(input: NewProductInput): Promise<Product> {
    if (db.products.all().some((p) => p.code.toLowerCase() === input.code.toLowerCase())) throw new Error('Ce code produit existe déjà.')
    const { initialStock, ...rest } = input
    const product = db.products.insert({ ...rest, id: newId('m'), stockQuantity: initialStock })
    if (initialStock > 0) {
      db.stockMovements.insert({ id: newId('sm'), productId: product.id, productName: product.name, type: 'in', quantity: initialStock, date: new Date().toISOString(), reason: 'Stock initial', operatorName: operator() })
    }
    recordAudit('create', 'pharmacy', `Produit ${product.name}`)
    return simulateLatency(product, 300)
  },

  /** Réception de marchandise (entrée) ou correction d'inventaire (ajustement positif ou négatif). */
  async recordStock(input: StockEntryInput): Promise<Product> {
    const product = db.products.get(input.productId)
    if (!product) throw new Error('Produit introuvable.')
    if (!Number.isInteger(input.quantity) || input.quantity === 0) throw new Error('La quantité doit être un nombre entier non nul.')
    if (input.type === 'in' && input.quantity < 0) throw new Error('Une réception doit avoir une quantité positive.')
    if (!input.reason.trim()) throw new Error('Indiquez le motif du mouvement.')
    if (product.stockQuantity + input.quantity < 0) throw new Error('Le stock ne peut pas devenir négatif.')
    const updated = db.products.update(product.id, { stockQuantity: product.stockQuantity + input.quantity })
    db.stockMovements.insert({ id: newId('sm'), productId: product.id, productName: product.name, type: input.type, quantity: input.quantity, date: new Date().toISOString(), reason: input.reason.trim(), operatorName: operator() })
    recordAudit('update', 'pharmacy', `${product.name} : ${input.quantity > 0 ? '+' : ''}${input.quantity} (${input.reason.trim()})`)
    return simulateLatency(updated, 250)
  },

  /** Délivre une ordonnance payée : décrémente les stocks et trace chaque sortie. */
  async dispense(id: string): Promise<Prescription> {
    const prescription = db.prescriptions.get(id)
    if (!prescription || prescription.status !== 'pending') throw new Error('Ordonnance introuvable ou déjà délivrée.')
    const invoice = db.invoices.get(prescription.invoiceId)
    if (invoice?.status !== 'paid') throw new Error('La facture de cette ordonnance n’est pas encore réglée.')
    const products = db.products.all()
    for (const line of prescription.lines) {
      const product = products.find((p) => p.id === line.productId)
      if (!product || product.stockQuantity < line.quantity) {
        throw new Error(`Stock insuffisant pour ${line.productName} (${product?.stockQuantity ?? 0} disponible).`)
      }
    }
    for (const line of prescription.lines) {
      const product = db.products.get(line.productId)!
      db.products.update(product.id, { stockQuantity: product.stockQuantity - line.quantity })
      db.stockMovements.insert({ id: newId('sm'), productId: product.id, productName: product.name, type: 'out', quantity: line.quantity, date: new Date().toISOString(), reason: `Dispensation ${prescription.number}`, operatorName: operator() })
    }
    const updated = db.prescriptions.update(id, { status: 'dispensed', dispensedAt: new Date().toISOString(), dispensedBy: operator() })
    recordAudit('update', 'pharmacy', `Ordonnance ${prescription.number} délivrée`)
    return simulateLatency(updated, 350)
  },
}
