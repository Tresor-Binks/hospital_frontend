import { Siren } from 'lucide-react'
import { createPlaceholderModule } from '@/core/modules/createPlaceholderModule'

// Module en préparation : la structure existe, les pages seront développées dans une étape ultérieure.
export const emergencyModule = createPlaceholderModule({
  id: 'emergency',
  label: 'Urgences',
  description: 'Prise en charge des urgences',
  icon: Siren,
  group: 'Clinique',
  basePath: '/urgences',
  plannedFeatures: [
    'Tri et niveaux de gravité',
    'Tableau des patients en cours',
    'Orientation vers un service',
    'Statistiques d’activité',
  ],
})
