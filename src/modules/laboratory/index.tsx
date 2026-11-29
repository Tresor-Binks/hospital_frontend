import { FlaskConical } from 'lucide-react'
import { lazyPage } from '@/core/modules/lazyPage'
import type { ModuleManifest } from '@/core/modules/types'

export const laboratoryModule: ModuleManifest = {
  id: 'laboratory', label: 'Laboratoire', description: 'Analyses biologiques', icon: FlaskConical, group: 'Clinique',
  basePath: '/laboratoire', requiredPermission: 'laboratory:view', implemented: true,
  navItems: [{ label: 'Demandes d’analyses', path: '' }],
  routes: [{ index: true, element: lazyPage(() => import('./pages/LaboratoryPage')) }],
}
