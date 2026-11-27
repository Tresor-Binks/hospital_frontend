import { CalendarClock } from 'lucide-react'
import { lazyPage } from '@/core/modules/lazyPage'
import type { ModuleManifest } from '@/core/modules/types'

export const appointmentsModule: ModuleManifest = {
  id: 'appointments',
  label: 'Rendez-vous et file d’attente',
  description: 'Planning et file d’attente',
  icon: CalendarClock,
  group: 'Clinique',
  basePath: '/rendez-vous',
  requiredPermission: 'appointments:view',
  implemented: true,
  navItems: [{ label: 'Rendez-vous', path: '' }, { label: 'File d’attente', path: 'file-attente' }],
  routes: [
    { index: true, element: lazyPage(() => import('./pages/AppointmentsPage')) },
    { path: 'file-attente', element: lazyPage(() => import('./pages/QueuePage')) },
  ],
}
