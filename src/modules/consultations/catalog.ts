import type { ConsultationAct } from '@/core/types'

/** Actes facturables que le médecin peut ajouter à une consultation (tarifs fictifs, FCFA). */
export const ACT_CATALOG: ConsultationAct[] = [
  { label: 'Injection', price: 2000 },
  { label: 'Pansement', price: 3000 },
  { label: 'Nébulisation', price: 5000 },
  { label: 'Électrocardiogramme (ECG)', price: 12000 },
]
