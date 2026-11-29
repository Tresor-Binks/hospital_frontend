import { HeartHandshake } from 'lucide-react'
import { lazyPage } from '@/core/modules/lazyPage'
import type { ModuleManifest } from '@/core/modules/types'

export const nursingModule: ModuleManifest = {
  id: 'nursing', label: 'Soins infirmiers', description: 'Constantes et soins', icon: HeartHandshake, group: 'Clinique',
  basePath: '/soins-infirmiers', requiredPermission: 'nursing:view', implemented: true,
  navItems: [{ label: 'Patients en soins', path: '' }],
  routes: [{ index: true, element: lazyPage(() => import('./pages/NursingPage')) }],
}
