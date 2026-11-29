import type { ModuleId } from '@/core/types'
import { db } from './db'

/** Travail en cours qui empêche de retirer un service (aucune donnée ne doit rester « orpheline »). */
export function pendingWorkFor(id: ModuleId): string | null {
  const count = (n: number, label: string) => (n > 0 ? `${n} ${label}` : null)
  switch (id) {
    case 'pharmacy': return count(db.prescriptions.all().filter((p) => p.status === 'pending').length, 'ordonnance(s) à délivrer')
    case 'laboratory': return count(db.examOrders.all().filter((o) => o.kind === 'lab' && o.status !== 'completed').length, 'examen(s) de laboratoire en cours')
    case 'imaging': return count(db.examOrders.all().filter((o) => o.kind === 'imaging' && o.status !== 'completed').length, 'examen(s) d’imagerie en cours')
    case 'hospitalization': return count(db.stays.all().filter((s) => s.status === 'requested' || s.status === 'active').length, 'séjour(s) en cours ou demandé(s)')
    case 'emergency': return count(db.emergencyCases.all().filter((c) => c.status !== 'closed').length, 'patient(s) aux urgences')
    case 'procurement': return count(db.purchaseOrders.all().filter((o) => o.status !== 'paid' && o.status !== 'cancelled').length, 'commande(s) non soldée(s)')
    case 'stocks': return count(db.inventories.all().filter((i) => i.status === 'open').length, 'inventaire(s) ouvert(s)')
    default: return null
  }
}
