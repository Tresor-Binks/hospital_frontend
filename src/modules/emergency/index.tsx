import { Siren } from 'lucide-react'
import { lazyPage } from '@/core/modules/lazyPage'
import type { ModuleManifest } from '@/core/modules/types'

export const emergencyModule: ModuleManifest = {
  id: 'emergency', label: 'Urgences', description: 'Tri et prise en charge des urgences', icon: Siren, group: 'Clinique',
  basePath: '/urgences', requiredPermission: 'emergency:view', implemented: true,
  navItems: [{ label: 'Patients aux urgences', path: '' }],
  routes: [{ index: true, element: lazyPage(() => import('./pages/EmergencyPage')) }],
}
