import { LineChart } from 'lucide-react'
import { lazyPage } from '@/core/modules/lazyPage'
import type { ModuleManifest } from '@/core/modules/types'

export const managementModule: ModuleManifest = {
  id: 'management', label: 'Direction et rapports', description: 'Pilotage et rapports', icon: LineChart, group: 'Gestion',
  basePath: '/direction', requiredPermission: 'management:view', implemented: true,
  navItems: [{ label: 'Synthèse', path: '' }],
  routes: [{ index: true, element: lazyPage(() => import('./pages/ReportsPage')) }],
}
