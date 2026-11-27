import { LayoutDashboard } from 'lucide-react'
import { lazyPage } from '@/core/modules/lazyPage'
import type { ModuleManifest } from '@/core/modules/types'

export const dashboardModule: ModuleManifest = {
  id: 'dashboard',
  label: 'Tableau de bord',
  description: 'Indicateurs et vue d’ensemble',
  icon: LayoutDashboard,
  group: 'Général',
  basePath: '/',
  requiredPermission: 'dashboard:view',
  alwaysEnabled: true,
  implemented: true,
  navItems: [{ label: 'Vue d’ensemble', path: '' }],
  routes: [{ index: true, element: lazyPage(() => import('./pages/DashboardPage')) }],
}
