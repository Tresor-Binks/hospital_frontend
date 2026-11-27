import { Boxes } from 'lucide-react'
import { createPlaceholderModule } from '@/core/modules/createPlaceholderModule'

// Module en préparation : la structure existe, les pages seront développées dans une étape ultérieure.
export const stocksModule = createPlaceholderModule({
  id: 'stocks',
  label: 'Stocks',
  description: 'Gestion des stocks de l’établissement',
  icon: Boxes,
  group: 'Logistique',
  basePath: '/stocks',
  plannedFeatures: [
    'Inventaires périodiques',
    'Alertes de seuil et de péremption',
    'Transferts entre dépôts',
    'Valorisation des stocks',
  ],
})
