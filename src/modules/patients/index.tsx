import { Users } from 'lucide-react'
import { lazyPage } from '@/core/modules/lazyPage'
import type { ModuleManifest } from '@/core/modules/types'

export const patientsModule: ModuleManifest = {
  id: 'patients',
  label: 'Patients',
  description: 'Dossiers et identité des patients',
  icon: Users,
  group: 'Clinique',
  basePath: '/patients',
  requiredPermission: 'patients:view',
  implemented: true,
  navItems: [{ label: 'Liste des patients', path: '' }],
  routes: [{ index: true, element: lazyPage(() => import('./pages/PatientsPage')) }],
}
