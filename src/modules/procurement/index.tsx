import { Truck } from 'lucide-react'
import { lazyPage } from '@/core/modules/lazyPage'
import type { ModuleManifest } from '@/core/modules/types'

export const procurementModule: ModuleManifest = {
  id: 'procurement', label: 'Achats et fournisseurs', description: 'Commandes, réceptions et fournisseurs', icon: Truck, group: 'Logistique',
  basePath: '/achats', requiredPermission: 'procurement:view', implemented: true,
  navItems: [{ label: 'Commandes', path: '' }, { label: 'Fournisseurs', path: 'fournisseurs' }],
  routes: [{ index: true, element: lazyPage(() => import('./pages/OrdersPage')) }, { path: 'fournisseurs', element: lazyPage(() => import('./pages/SuppliersPage')) }],
}
