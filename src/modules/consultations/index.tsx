import { Stethoscope } from 'lucide-react'
import { lazyPage } from '@/core/modules/lazyPage'
import type { ModuleManifest } from '@/core/modules/types'

export const consultationsModule: ModuleManifest = {
  id: 'consultations',
  label: 'Consultations',
  description: 'Consultations médicales',
  icon: Stethoscope,
  group: 'Clinique',
  basePath: '/consultations',
  requiredPermission: 'consultations:view',
  implemented: true,
  navItems: [{ label: 'Salle d’attente et historique', path: '' }],
  routes: [
    { index: true, element: lazyPage(() => import('./pages/ConsultationsPage')) },
    { path: ':id', element: lazyPage(() => import('./pages/ConsultationWorkspacePage')) },
  ],
}
