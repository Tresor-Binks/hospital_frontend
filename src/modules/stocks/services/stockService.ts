import type { Inventory, Product, StockMovement } from '@/core/types'
import { simulateLatency } from '@/core/api/client'
import { newId, nextNumber } from '@/core/api/mockDb'
import { getCurrentActor } from '@/core/auth/actor'
import { requirePermission } from '@/core/auth/guard'
import { db } from '@/mocks/db'
import { recordAudit } from '@/mocks/audit'

export type StockLevel = 'out' | 'low' | 'ok'
export const stockLevel = (p: Product): StockLevel => (p.stockQuantity === 0 ? 'out' : p.stockQuantity < p.minimumThreshold ? 'low' : 'ok')
export const daysUntil = (iso: string) => Math.round((new Date(iso).getTime() - Date.now()) / 86_400_000)

export type NewProductInput = Omit<Product, 'id' | 'stockQuantity'> & { initialStock: number }
export interface StockEntryInput { productId: string; type: 'in' | 'adjustment'; quantity: number; reason: string }

const operator = () => getCurrentActor()?.fullName ?? 'Système'

/** Pendant un inventaire, les mouvements de stock sont suspendus pour que le comptage reste fiable. */
export function assertNoOpenInventory() {
  if (db.inventories.all().some((i) => i.status === 'open')) throw new Error('Inventaire en cours : les mouvements de stock sont suspendus jusqu’à sa validation.')
}

/** Écrit un mouvement de stock et met à jour la quantité (utilisé par les autres services). */
export function moveStock(productId: string, type: StockMovement['type'], quantity: number, reason: string, operatorName = operator()): Product {
  const product = db.products.get(productId)
  if (!product) throw new Error('Produit introuvable.')
  if (product.stockQuantity + quantity < 0) throw new Error(`Stock insuffisant pour ${product.name}.`)
  const updated = db.products.update(productId, { stockQuantity: product.stockQuantity + quantity })
  db.stockMovements.insert({ id: newId('sm'), productId, productName: product.name, type, quantity, date: new Date().toISOString(), reason, operatorName })
  return updated
}

// Services simulés. Plus tard : /api/products/, /api/stock-movements/, /api/inventories/
export const stockService = {
  listProducts: (): Promise<Product[]> => simulateLatency(db.products.all()),
  listMovements: (): Promise<StockMovement[]> => simulateLatency(db.stockMovements.all().sort((a, b) => b.date.localeCompare(a.date))),

  async createProduct(input: NewProductInput): Promise<Product> {
    requirePermission('stocks:manage')
    if (db.products.all().some((p) => p.code.toLowerCase() === input.code.toLowerCase())) throw new Error('Ce code produit existe déjà.')
    const { initialStock, ...rest } = input
    const product = db.products.insert({ ...rest, id: newId('m'), stockQuantity: 0 })
    if (initialStock > 0) { assertNoOpenInventory(); moveStock(product.id, 'in', initialStock, 'Stock initial') }
    recordAudit('create', 'stocks', `Produit ${product.name}`)
    return simulateLatency(db.products.get(product.id)!, 300)
  },

  async recordStock(input: StockEntryInput): Promise<Product> {
    requirePermission('stocks:manage')
    assertNoOpenInventory()
    if (!Number.isInteger(input.quantity) || input.quantity === 0) throw new Error('La quantité doit être un nombre entier non nul.')
    if (input.type === 'in' && input.quantity < 0) throw new Error('Une réception doit avoir une quantité positive.')
    if (!input.reason.trim()) throw new Error('Indiquez le motif du mouvement.')
    const updated = moveStock(input.productId, input.type, input.quantity, input.reason.trim())
    recordAudit('update', 'stocks', `${updated.name} : ${input.quantity > 0 ? '+' : ''}${input.quantity} (${input.reason.trim()})`)
    return simulateLatency(updated, 250)
  },

  listInventories: (): Promise<Inventory[]> => simulateLatency(db.inventories.all().sort((a, b) => b.startedAt.localeCompare(a.startedAt))),

  async startInventory(): Promise<Inventory> {
    requirePermission('stocks:manage')
    if (db.inventories.all().some((i) => i.status === 'open')) throw new Error('Un inventaire est déjà ouvert.')
    const inventory = db.inventories.insert({
      id: newId('iv'), number: nextNumber(`INV-${new Date().getFullYear()}`, db.inventories.all().map((i) => i.number)),
      startedAt: new Date().toISOString(), startedBy: operator(), status: 'open',
      lines: db.products.all().map((p) => ({ productId: p.id, productName: p.name, systemQuantity: p.stockQuantity })),
    })
    recordAudit('create', 'stocks', `Inventaire ${inventory.number} ouvert`)
    return simulateLatency(inventory, 300)
  },

  async saveCounts({ id, counts }: { id: string; counts: Record<string, number | undefined> }): Promise<Inventory> {
    requirePermission('stocks:manage')
    const inv = db.inventories.get(id)
    if (!inv || inv.status !== 'open') throw new Error('Inventaire introuvable ou déjà validé.')
    if (Object.values(counts).some((c) => c !== undefined && (!Number.isInteger(c) || c < 0))) throw new Error('Les quantités comptées doivent être des entiers positifs.')
    return simulateLatency(db.inventories.update(id, { lines: inv.lines.map((l) => ({ ...l, countedQuantity: counts[l.productId] })) }), 200)
  },

  /** Validation : chaque écart devient un ajustement de stock tracé. Tous les produits doivent être comptés. */
  async validateInventory(id: string): Promise<{ inventory: Inventory; adjustments: number }> {
    requirePermission('stocks:manage')
    const inv = db.inventories.get(id)
    if (!inv || inv.status !== 'open') throw new Error('Inventaire introuvable ou déjà validé.')
    const missing = inv.lines.filter((l) => l.countedQuantity === undefined)
    if (missing.length) throw new Error(`${missing.length} produit(s) non compté(s) : ${missing.slice(0, 3).map((m) => m.productName).join(', ')}${missing.length > 3 ? '…' : ''}`)
    let adjustments = 0
    for (const l of inv.lines) {
      const gap = (l.countedQuantity as number) - l.systemQuantity
      if (gap !== 0) { moveStock(l.productId, 'adjustment', gap, `Inventaire ${inv.number}`); adjustments++ }
    }
    const validated = db.inventories.update(id, { status: 'validated', validatedAt: new Date().toISOString(), validatedBy: operator() })
    recordAudit('update', 'stocks', `Inventaire ${inv.number} validé (${adjustments} écart(s))`)
    return simulateLatency({ inventory: validated, adjustments }, 350)
  },
}
