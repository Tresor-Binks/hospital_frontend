import { BriefcaseBusiness } from 'lucide-react'
import { createPlaceholderModule } from '@/core/modules/createPlaceholderModule'

// Module en préparation : la structure existe, les pages seront développées dans une étape ultérieure.
export const hrModule = createPlaceholderModule({
  id: 'hr',
  label: 'Ressources humaines',
  description: 'Personnel et plannings',
  icon: BriefcaseBusiness,
  group: 'Gestion',
  basePath: '/ressources-humaines',
  plannedFeatures: [
    'Dossiers du personnel',
    'Plannings de garde',
    'Congés et absences',
    'Paie (préparation)',
  ],
})
