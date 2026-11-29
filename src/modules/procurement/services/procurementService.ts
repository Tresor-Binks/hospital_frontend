import type { PurchaseOrder, Supplier } from '@/core/types'
import { simulateLatency } from '@/core/api/client'
import { newId, nextNumber } from '@/core/api/mockDb'
import { getCurrentActor } from '@/core/auth/actor'
import { requirePermission } from '@/core/auth/guard'
import { requireModule } from '@/core/modules/moduleService'
import { db } from '@/mocks/db'
import { recordAudit } from '@/mocks/audit'
import { assertNoOpenInventory, moveStock } from '@/modules/stocks/services/stockService'

export const orderTotal = (o: PurchaseOrder) => o.lines.reduce((s, l) => s + l.quantity * l.unitCost, 0)
export const receivedValue = (o: PurchaseOrder) => o.receptions.reduce((s, r) => s + r.amount, 0)
const actorName = () => getCurrentActor()?.fullName ?? 'Système'
const need = (id: string) => { const o = db.purchaseOrders.get(id); if (!o) throw new Error('Commande introuvable.'); return o }

// Services simulés. Plus tard : /api/suppliers/ et /api/purchase-orders/ (+ actions send, receive, pay, cancel)
export const procurementService = {
  listSuppliers: (): Promise<Supplier[]> => simulateLatency(db.suppliers.all()),
  listOrders: (): Promise<PurchaseOrder[]> => simulateLatency(db.purchaseOrders.all().sort((a, b) => b.createdAt.localeCompare(a.createdAt))),

  async createSupplier(input: Omit<Supplier, 'id' | 'active'>): Promise<Supplier> {
    requirePermission('procurement:manage'); requireModule('procurement')
    if (!input.name.trim()) throw new Error('Le nom du fournisseur est obligatoire.')
    if (db.suppliers.all().some((s) => s.name.toLowerCase() === input.name.trim().toLowerCase())) throw new Error('Ce fournisseur existe déjà.')
    const supplier = db.suppliers.insert({ ...input, name: input.name.trim(), id: newId('sup'), active: true })
    recordAudit('create', 'procurement', `Fournisseur ${supplier.name}`)
    return simulateLatency(supplier, 250)
  },
  async setSupplierActive({ id, active }: { id: string; active: boolean }): Promise<void> {
    requirePermission('procurement:manage')
    const s = db.suppliers.update(id, { active })
    recordAudit('update', 'procurement', `Fournisseur ${s.name} ${active ? 'réactivé' : 'désactivé'}`)
    await simulateLatency(null, 200)
  },

  async createOrder(input: { supplierId: string; lines: { productId: string; quantity: number; unitCost: number }[] }): Promise<PurchaseOrder> {
    requirePermission('procurement:manage'); requireModule('procurement')
    const supplier = db.suppliers.get(input.supplierId)
    if (!supplier?.active) throw new Error('Fournisseur introuvable ou désactivé.')
    if (input.lines.length === 0) throw new Error('Ajoutez au moins un produit.')
    const lines = input.lines.map((l) => {
      const p = db.products.get(l.productId)
      if (!p) throw new Error('Produit inconnu.')
      if (!Number.isInteger(l.quantity) || l.quantity <= 0 || !(l.unitCost > 0)) throw new Error(`Quantité ou coût invalide pour ${p.name}.`)
      return { productId: p.id, productName: p.name, quantity: l.quantity, unitCost: l.unitCost, receivedQuantity: 0 }
    })
    if (new Set(lines.map((l) => l.productId)).size !== lines.length) throw new Error('Un produit apparaît deux fois dans la commande.')
    const order = db.purchaseOrders.insert({
      id: newId('bc'), number: nextNumber(`BC-${new Date().getFullYear()}`, db.purchaseOrders.all().map((o) => o.number)), supplierId: supplier.id, supplierName: supplier.name,
      createdAt: new Date().toISOString(), createdBy: actorName(), lines, status: 'draft', receptions: [],
    })
    recordAudit('create', 'procurement', `Commande ${order.number}`)
    return simulateLatency(order, 300)
  },

  async send(id: string): Promise<PurchaseOrder> {
    requirePermission('procurement:manage')
    const o = need(id)
    if (o.status !== 'draft') throw new Error('Seul un brouillon peut être envoyé.')
    recordAudit('update', 'procurement', `Commande ${o.number} envoyée`)
    return simulateLatency(db.purchaseOrders.update(id, { status: 'ordered' }), 250)
  },

  async cancel(id: string): Promise<PurchaseOrder> {
    requirePermission('procurement:manage')
    const o = need(id)
    if ((o.status !== 'draft' && o.status !== 'ordered') || o.receptions.length) throw new Error('Cette commande ne peut plus être annulée.')
    recordAudit('delete', 'procurement', `Commande ${o.number} annulée`)
    return simulateLatency(db.purchaseOrders.update(id, { status: 'cancelled' }), 250)
  },

  /** Réception (totale ou partielle) : alimente le stock et crée la dette fournisseur. */
  async receive({ id, quantities }: { id: string; quantities: Record<string, number> }): Promise<PurchaseOrder> {
    requirePermission('procurement:manage'); requireModule('stocks')
    assertNoOpenInventory()
    const o = need(id)
    if (o.status !== 'ordered' && o.status !== 'partial') throw new Error('Cette commande n’est pas en attente de livraison.')
    let amount = 0
    const lines = o.lines.map((l) => {
      const q = quantities[l.productId] ?? 0
      if (!Number.isInteger(q) || q < 0) throw new Error(`Quantité invalide pour ${l.productName}.`)
      if (q > l.quantity - l.receivedQuantity) throw new Error(`${l.productName} : vous ne pouvez pas réceptionner plus que le reste à livrer (${l.quantity - l.receivedQuantity}).`)
      amount += q * l.unitCost
      return { ...l, receivedQuantity: l.receivedQuantity + q }
    })
    if (amount === 0) throw new Error('Saisissez au moins une quantité reçue.')
    o.lines.forEach((l) => { const q = quantities[l.productId] ?? 0; if (q > 0) moveStock(l.productId, 'in', q, `Réception ${o.number}`) })
    const complete = lines.every((l) => l.receivedQuantity === l.quantity)
    recordAudit('update', 'procurement', `Réception ${o.number} (${amount} FCFA)`)
    return simulateLatency(db.purchaseOrders.update(id, { lines, status: complete ? 'received' : 'partial', receptions: [...o.receptions, { date: new Date().toISOString(), amount, by: actorName() }] }), 350)
  },

  /** Paiement du fournisseur : réservé à la comptabilité. */
  async pay({ id, account }: { id: string; account: '571' | '521' }): Promise<PurchaseOrder> {
    requirePermission('accounting:manage')
    const o = need(id)
    if (o.status !== 'received') throw new Error('La commande doit être entièrement réceptionnée avant d’être payée.')
    recordAudit('update', 'procurement', `Paiement ${o.number} (${receivedValue(o)} FCFA)`)
    return simulateLatency(db.purchaseOrders.update(id, { status: 'paid', paidAt: new Date().toISOString(), paymentAccount: account }), 300)
  },
}
