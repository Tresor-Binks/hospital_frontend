import { LineChart } from 'lucide-react'
import { createPlaceholderModule } from '@/core/modules/createPlaceholderModule'

// Module en préparation : la structure existe, les pages seront développées dans une étape ultérieure.
export const managementModule = createPlaceholderModule({
  id: 'management',
  label: 'Direction et rapports',
  description: 'Pilotage et rapports de direction',
  icon: LineChart,
  group: 'Gestion',
  basePath: '/direction',
  plannedFeatures: [
    'Indicateurs d’activité consolidés',
    'Rapports financiers',
    'Exports de rapports',
    'Comparaison de périodes',
  ],
})
