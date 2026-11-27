import { Wallet } from 'lucide-react'
import { lazyPage } from '@/core/modules/lazyPage'
import type { ModuleManifest } from '@/core/modules/types'

export const cashierModule: ModuleManifest = {
  id: 'cashier',
  label: 'Caisse',
  description: 'Sessions de caisse et encaissements',
  icon: Wallet,
  group: 'Finance',
  basePath: '/caisse',
  requiredPermission: 'cashier:view',
  implemented: true,
  navItems: [{ label: 'Encaissement', path: '' }, { label: 'Paiements', path: 'paiements' }, { label: 'Sessions de caisse', path: 'sessions' }],
  routes: [
    { index: true, element: lazyPage(() => import('./pages/CashierPage')) },
    { path: 'sessions', element: lazyPage(() => import('./pages/CashSessionsPage')) },
    { path: 'paiements', element: lazyPage(() => import('./pages/PaymentsPage')) },
  ],
}
