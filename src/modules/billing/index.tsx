import { Receipt } from 'lucide-react'
import { lazyPage } from '@/core/modules/lazyPage'
import type { ModuleManifest } from '@/core/modules/types'

export const billingModule: ModuleManifest = {
  id: 'billing',
  label: 'Facturation',
  description: 'Factures patients',
  icon: Receipt,
  group: 'Finance',
  basePath: '/facturation',
  requiredPermission: 'billing:view',
  implemented: true,
  navItems: [{ label: 'Factures', path: '' }],
  routes: [{ index: true, element: lazyPage(() => import('./pages/InvoicesPage')) }],
}
