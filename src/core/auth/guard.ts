import type { PermissionCode } from '@/core/types'
import { getCurrentActor } from './actor'
import { getRole } from './roles'

/**
 * Contrôle d'autorisation des services simulés (équivalent des permissions DRF côté Django).
 * Même si l'interface masque un bouton, l'action est refusée si le profil n'y a pas droit.
 */
export function requirePermission(permission: PermissionCode): void {
  const actor = getCurrentActor()
  if (!actor) throw new Error('Session expirée : reconnectez-vous.')
  if (!getRole(actor.roleId).permissions.includes(permission)) throw new Error('Votre profil n’est pas autorisé à effectuer cette action.')
}
