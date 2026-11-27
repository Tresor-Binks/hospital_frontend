import { Truck } from 'lucide-react'
import { createPlaceholderModule } from '@/core/modules/createPlaceholderModule'

// Module en préparation : la structure existe, les pages seront développées dans une étape ultérieure.
export const procurementModule = createPlaceholderModule({
  id: 'procurement',
  label: 'Achats et fournisseurs',
  description: 'Commandes et fournisseurs',
  icon: Truck,
  group: 'Logistique',
  basePath: '/achats',
  plannedFeatures: [
    'Annuaire des fournisseurs',
    'Bons de commande',
    'Réceptions de marchandises',
    'Suivi des factures fournisseurs',
  ],
})
