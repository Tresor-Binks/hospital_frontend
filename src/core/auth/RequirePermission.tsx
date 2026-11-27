import type { ReactNode } from 'react'
import type { PermissionCode } from '@/core/types'
import { useAuth } from './AuthContext'

/** Masque son contenu si l'utilisateur n'a pas la permission (affichage uniquement). */
export function RequirePermission({
  permission, children, fallback = null,
}: { permission: PermissionCode; children: ReactNode; fallback?: ReactNode }) {
  const { can } = useAuth()
  return <>{can(permission) ? children : fallback}</>
}
