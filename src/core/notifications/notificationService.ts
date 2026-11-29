import type { AppNotification, PermissionCode } from '@/core/types'
import { simulateLatency } from '@/core/api/client'
import { getCurrentActor } from '@/core/auth/actor'
import { getRole } from '@/core/auth/roles'
import { isModuleEnabledSync } from '@/core/modules/moduleService'
import { db } from '@/mocks/db'

// Notifications calculées à partir de l'état réel de l'application et des droits du profil.
// Plus tard : GET /api/notifications/
export const notificationService = {
  async list(): Promise<AppNotification[]> {
    const actor = getCurrentActor()
    const perms = actor ? getRole(actor.roleId).permissions : []
    const can = (p: PermissionCode) => perms.includes(p)
    const invoices = db.invoices.all()
    const paid = (id?: string) => !id || invoices.find((i) => i.id === id)?.status === 'paid'
    const ROUTES: Record<string, string> = {
      'n-stock': '/stocks', 'n-rx': '/pharmacie', 'n-lab': '/laboratoire', 'n-img': '/imagerie', 'n-bed': '/hospitalisation', 'n-out': '/hospitalisation',
      'n-er': '/urgences', 'n-cash': '/caisse', 'n-po': '/achats', 'n-pay': '/achats', 'n-hr': '/ressources-humaines/conges', 'n-q': '/consultations',
    }
    const out: AppNotification[] = []
    const add = (id: string, title: string, message: string, n: number) => { if (n > 0) out.push({ id, title, message: `${n} ${message}`, createdAt: new Date().toISOString(), read: false, to: ROUTES[id] }) }

    if (can('stocks:view') && isModuleEnabledSync('stocks')) add('n-stock', 'Stock', 'produit(s) sous le seuil minimal.', db.products.all().filter((p) => p.stockQuantity < p.minimumThreshold).length)
    if (can('pharmacy:manage') && isModuleEnabledSync('pharmacy')) add('n-rx', 'Pharmacie', 'ordonnance(s) payée(s) à délivrer.', db.prescriptions.all().filter((p) => p.status === 'pending' && paid(p.invoiceId)).length)
    if (can('laboratory:manage') && isModuleEnabledSync('laboratory')) add('n-lab', 'Laboratoire', 'demande(s) d’analyse prête(s).', db.examOrders.all().filter((o) => o.kind === 'lab' && o.status === 'requested' && paid(o.invoiceId)).length)
    if (can('imaging:manage') && isModuleEnabledSync('imaging')) add('n-img', 'Imagerie', 'examen(s) prêt(s) à réaliser.', db.examOrders.all().filter((o) => o.kind === 'imaging' && o.status === 'requested' && paid(o.invoiceId)).length)
    if (can('hospitalization:manage') && isModuleEnabledSync('hospitalization')) {
      add('n-bed', 'Hospitalisation', 'demande(s) de lit en attente.', db.stays.all().filter((s) => s.status === 'requested').length)
      add('n-out', 'Hospitalisation', 'sortie(s) ordonnée(s) à effectuer.', db.stays.all().filter((s) => s.status === 'active' && s.dischargeOrderedBy).length)
    }
    if (can('emergency:manage') && isModuleEnabledSync('emergency')) add('n-er', 'Urgences', 'patient(s) en attente de prise en charge.', db.emergencyCases.all().filter((c) => c.status === 'waiting').length)
    if (can('cashier:manage')) add('n-cash', 'Caisse', 'facture(s) à encaisser.', invoices.filter((i) => i.status === 'issued' || i.status === 'partiallyPaid').length)
    if (can('procurement:manage') && isModuleEnabledSync('procurement')) add('n-po', 'Achats', 'commande(s) en attente de livraison.', db.purchaseOrders.all().filter((o) => o.status === 'ordered' || o.status === 'partial').length)
    if (can('accounting:manage') && isModuleEnabledSync('procurement')) add('n-pay', 'Comptabilité', 'fournisseur(s) à payer.', db.purchaseOrders.all().filter((o) => o.status === 'received').length)
    if (can('hr:manage') && isModuleEnabledSync('hr')) add('n-hr', 'Ressources humaines', 'demande(s) de congé à traiter.', db.leaves.all().filter((l) => l.status === 'requested').length)
    if (can('consultations:manage')) add('n-q', 'Consultations', 'patient(s) en salle d’attente.', db.appointments.all().filter((a) => a.status === 'checkedIn' && (actor?.roleId !== 'doctor' || a.doctorName === actor.fullName)).length)
    return simulateLatency(out, 150)
  },
}
