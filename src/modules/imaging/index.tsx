import { ScanLine } from 'lucide-react'
import { lazyPage } from '@/core/modules/lazyPage'
import type { ModuleManifest } from '@/core/modules/types'

export const imagingModule: ModuleManifest = {
  id: 'imaging', label: 'Imagerie', description: 'Examens d’imagerie médicale', icon: ScanLine, group: 'Clinique',
  basePath: '/imagerie', requiredPermission: 'imaging:view', implemented: true,
  navItems: [{ label: 'Demandes d’examens', path: '' }],
  routes: [{ index: true, element: lazyPage(() => import('./pages/ImagingPage')) }],
}
