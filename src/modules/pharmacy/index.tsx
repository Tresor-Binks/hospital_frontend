import { Pill } from 'lucide-react'
import { lazyPage } from '@/core/modules/lazyPage'
import type { ModuleManifest } from '@/core/modules/types'

export const pharmacyModule: ModuleManifest = {
  id: 'pharmacy', label: 'Pharmacie', description: 'Dispensation des ordonnances', icon: Pill, group: 'Clinique',
  basePath: '/pharmacie', requiredPermission: 'pharmacy:view', implemented: true,
  navItems: [{ label: 'Ordonnances', path: '' }],
  routes: [{ index: true, element: lazyPage(() => import('./pages/PrescriptionsPage')) }],
}
