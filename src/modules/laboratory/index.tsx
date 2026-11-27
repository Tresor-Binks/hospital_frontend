import { FlaskConical } from 'lucide-react'
import { createPlaceholderModule } from '@/core/modules/createPlaceholderModule'

// Module en préparation : la structure existe, les pages seront développées dans une étape ultérieure.
export const laboratoryModule = createPlaceholderModule({
  id: 'laboratory',
  label: 'Laboratoire',
  description: 'Analyses biologiques',
  icon: FlaskConical,
  group: 'Clinique',
  basePath: '/laboratoire',
  plannedFeatures: [
    'Demandes d’analyses',
    'Saisie et validation des résultats',
    'Catalogue des examens',
    'Impression des comptes rendus',
  ],
})
