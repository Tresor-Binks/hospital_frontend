import { BriefcaseBusiness } from 'lucide-react'
import { lazyPage } from '@/core/modules/lazyPage'
import type { ModuleManifest } from '@/core/modules/types'

export const hrModule: ModuleManifest = {
  id: 'hr', label: 'Ressources humaines', description: 'Personnel, congés et gardes', icon: BriefcaseBusiness, group: 'Gestion',
  basePath: '/ressources-humaines', requiredPermission: 'hr:view', implemented: true,
  navItems: [{ label: 'Personnel', path: '' }, { label: 'Congés', path: 'conges' }, { label: 'Planning de garde', path: 'gardes' }],
  routes: [
    { index: true, element: lazyPage(() => import('./pages/EmployeesPage')) },
    { path: 'conges', element: lazyPage(() => import('./pages/LeavesPage')) },
    { path: 'gardes', element: lazyPage(() => import('./pages/ShiftsPage')) },
  ],
}
