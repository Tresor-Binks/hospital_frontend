import { UserCog } from 'lucide-react'
import { lazyPage } from '@/core/modules/lazyPage'
import type { ModuleManifest } from '@/core/modules/types'

export const usersModule: ModuleManifest = {
  id: 'users',
  label: 'Utilisateurs et permissions',
  description: 'Comptes, profils et autorisations',
  icon: UserCog,
  group: 'Système',
  basePath: '/utilisateurs',
  requiredPermission: 'users:view',
  alwaysEnabled: true,
  implemented: true,
  navItems: [{ label: 'Utilisateurs', path: '' }, { label: 'Profils et permissions', path: 'profils' }],
  routes: [
    { index: true, element: lazyPage(() => import('./pages/UsersPage')) },
    { path: 'profils', element: lazyPage(() => import('./pages/RolesPage')) },
  ],
}
