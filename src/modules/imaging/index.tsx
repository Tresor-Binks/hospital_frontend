import { ScanLine } from 'lucide-react'
import { createPlaceholderModule } from '@/core/modules/createPlaceholderModule'

// Module en préparation : la structure existe, les pages seront développées dans une étape ultérieure.
export const imagingModule = createPlaceholderModule({
  id: 'imaging',
  label: 'Imagerie',
  description: 'Examens d’imagerie médicale',
  icon: ScanLine,
  group: 'Clinique',
  basePath: '/imagerie',
  plannedFeatures: [
    'Demandes d’examens',
    'Planning des salles',
    'Comptes rendus radiologiques',
    'Archivage des images',
  ],
})
