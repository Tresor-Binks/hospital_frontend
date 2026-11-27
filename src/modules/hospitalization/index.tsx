import { BedDouble } from 'lucide-react'
import { createPlaceholderModule } from '@/core/modules/createPlaceholderModule'

// Module en préparation : la structure existe, les pages seront développées dans une étape ultérieure.
export const hospitalizationModule = createPlaceholderModule({
  id: 'hospitalization',
  label: 'Hospitalisation',
  description: 'Lits, séjours et sorties',
  icon: BedDouble,
  group: 'Clinique',
  basePath: '/hospitalisation',
  plannedFeatures: [
    'Plan d’occupation des lits',
    'Admission et transfert de service',
    'Suivi du séjour',
    'Sortie et résumé de séjour',
  ],
})
