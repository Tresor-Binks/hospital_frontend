import { ClipboardList } from 'lucide-react'
import { lazyPage } from '@/core/modules/lazyPage'
import type { ModuleManifest } from '@/core/modules/types'

export const receptionModule: ModuleManifest = {
  id: 'reception',
  label: 'Accueil et admissions',
  description: 'Accueil des patients et admissions',
  icon: ClipboardList,
  group: 'Clinique',
  basePath: '/accueil',
  requiredPermission: 'reception:view',
  implemented: true,
  navItems: [{ label: 'Admissions', path: '' }],
  routes: [{ index: true, element: lazyPage(() => import('./pages/AdmissionsPage')) }],
}
