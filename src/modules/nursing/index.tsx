import { HeartHandshake } from 'lucide-react'
import { createPlaceholderModule } from '@/core/modules/createPlaceholderModule'

// Module en préparation : la structure existe, les pages seront développées dans une étape ultérieure.
export const nursingModule = createPlaceholderModule({
  id: 'nursing',
  label: 'Soins infirmiers',
  description: 'Suivi des soins et des constantes',
  icon: HeartHandshake,
  group: 'Clinique',
  basePath: '/soins-infirmiers',
  plannedFeatures: [
    'Plan de soins par patient',
    'Saisie des constantes vitales',
    'Administration des traitements',
    'Transmissions entre équipes',
  ],
})
