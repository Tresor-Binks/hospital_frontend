import { Pill } from 'lucide-react'
import { lazyPage } from '@/core/modules/lazyPage'
import type { ModuleManifest } from '@/core/modules/types'

export const pharmacyModule: ModuleManifest = {
  id: 'pharmacy',
  label: 'Pharmacie',
  description: 'Produits et dispensation',
  icon: Pill,
  group: 'Clinique',
  basePath: '/pharmacie',
  requiredPermission: 'pharmacy:view',
  implemented: true,
  navItems: [{ label: 'Ordonnances', path: '' }, { label: 'Produits et stock', path: 'produits' }, { label: 'Mouvements de stock', path: 'mouvements' }],
  routes: [
    { index: true, element: lazyPage(() => import('./pages/PrescriptionsPage')) },
    { path: 'produits', element: lazyPage(() => import('./pages/ProductsPage')) },
    { path: 'mouvements', element: lazyPage(() => import('./pages/StockMovementsPage')) },
  ],
}
