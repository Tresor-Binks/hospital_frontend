import type { LucideIcon } from 'lucide-react'
import type { RouteObject } from 'react-router-dom'
import type { ModuleId, PermissionCode } from '@/core/types'

export type ModuleGroup = 'Général' | 'Clinique' | 'Finance' | 'Logistique' | 'Gestion' | 'Système'

export interface ModuleNavItem {
  label: string
  /** Chemin relatif à `basePath` ('' = page d'accueil du module). */
  path: string
}

/** Déclaration d'un module : le menu et le routeur en sont déduits automatiquement. */
export interface ModuleManifest {
  id: ModuleId
  label: string
  description: string
  icon: LucideIcon
  group: ModuleGroup
  basePath: string
  requiredPermission: PermissionCode
  /** Ne peut pas être désactivé (sinon l'administrateur serait enfermé dehors). */
  alwaysEnabled?: boolean
  /** false = structure prête, pages à développer. */
  implemented: boolean
  navItems: ModuleNavItem[]
  routes: RouteObject[]
}
