import { Calculator } from 'lucide-react'
import { lazyPage } from '@/core/modules/lazyPage'
import type { ModuleManifest } from '@/core/modules/types'

export const accountingModule: ModuleManifest = {
  id: 'accounting',
  label: 'Comptabilité',
  description: 'Journal et écritures comptables',
  icon: Calculator,
  group: 'Finance',
  basePath: '/comptabilite',
  requiredPermission: 'accounting:view',
  implemented: true,
  navItems: [{ label: 'Journal', path: '' }],
  routes: [{ index: true, element: lazyPage(() => import('./pages/LedgerPage')) }],
}
