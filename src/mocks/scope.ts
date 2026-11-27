import { getCurrentActor } from '@/core/auth/actor'

/** Nom du médecin connecté si le profil est « médecin » (il ne voit que ses patients), sinon null. */
export function doctorScope(): string | null {
  const actor = getCurrentActor()
  return actor?.roleId === 'doctor' ? actor.fullName : null
}
/** Nom du caissier connecté si le profil est « caissier » (il ne voit que sa propre caisse), sinon null. */
export function cashierScope(): string | null {
  const actor = getCurrentActor()
  return actor?.roleId === 'cashier' ? actor.fullName : null
}
