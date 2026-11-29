import { Settings } from 'lucide-react'
import { lazyPage } from '@/core/modules/lazyPage'
import type { ModuleManifest } from '@/core/modules/types'

export const administrationModule: ModuleManifest = {
  id: 'administration',
  label: 'Administration',
  description: 'Configuration de l’application et activation des modules',
  icon: Settings,
  group: 'Système',
  basePath: '/administration',
  requiredPermission: 'administration:view',
  alwaysEnabled: true,
  implemented: true,
  navItems: [{ label: 'Services', path: '' }],
  routes: [{ index: true, element: lazyPage(() => import('./pages/ModulesAdminPage')) }],
}
