import { BedDouble } from 'lucide-react'
import { lazyPage } from '@/core/modules/lazyPage'
import type { ModuleManifest } from '@/core/modules/types'

export const hospitalizationModule: ModuleManifest = {
  id: 'hospitalization', label: 'Hospitalisation', description: 'Lits, séjours et sorties', icon: BedDouble, group: 'Clinique',
  basePath: '/hospitalisation', requiredPermission: 'hospitalization:view', implemented: true,
  navItems: [{ label: 'Lits et séjours', path: '' }],
  routes: [{ index: true, element: lazyPage(() => import('./pages/HospitalizationPage')) }],
}
