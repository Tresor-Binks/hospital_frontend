import { Boxes } from 'lucide-react'
import { lazyPage } from '@/core/modules/lazyPage'
import type { ModuleManifest } from '@/core/modules/types'

export const stocksModule: ModuleManifest = {
  id: 'stocks', label: 'Stocks', description: 'Produits, mouvements, alertes et inventaires', icon: Boxes, group: 'Logistique',
  basePath: '/stocks', requiredPermission: 'stocks:view', implemented: true,
  navItems: [{ label: 'Alertes', path: '' }, { label: 'Produits', path: 'produits' }, { label: 'Mouvements', path: 'mouvements' }, { label: 'Inventaires', path: 'inventaires' }],
  routes: [
    { index: true, element: lazyPage(() => import('./pages/StockAlertsPage')) },
    { path: 'produits', element: lazyPage(() => import('./pages/ProductsPage')) },
    { path: 'mouvements', element: lazyPage(() => import('./pages/StockMovementsPage')) },
    { path: 'inventaires', element: lazyPage(() => import('./pages/InventoriesPage')) },
  ],
}
