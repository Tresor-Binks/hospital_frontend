import type { ExamKind } from '@/core/types'

export interface CatalogTest {
  code: string
  label: string
  price: number
  unit?: string
  /** Bornes de référence pour un résultat numérique. */
  min?: number
  max?: number
  /** Résultat « Positif » / « Négatif ». */
  qualitative?: boolean
}

export const LAB_CATALOG: CatalogTest[] = [
  { code: 'GLY', label: 'Glycémie à jeun', price: 3500, unit: 'g/L', min: 0.7, max: 1.1 },
  { code: 'HB', label: 'Hémoglobine', price: 4000, unit: 'g/dL', min: 12, max: 17 },
  { code: 'GB', label: 'Globules blancs', price: 4500, unit: 'G/L', min: 4, max: 10 },
  { code: 'CRP', label: 'Protéine C réactive (CRP)', price: 6000, unit: 'mg/L', min: 0, max: 6 },
  { code: 'CREA', label: 'Créatinine', price: 5000, unit: 'mg/L', min: 6, max: 13 },
  { code: 'TDR', label: 'Test de diagnostic rapide du paludisme', price: 3000, qualitative: true },
]
export const IMAGING_CATALOG: CatalogTest[] = [
  { code: 'RXT', label: 'Radiographie du thorax', price: 15000 },
  { code: 'RXM', label: 'Radiographie d’un membre', price: 12000 },
  { code: 'ECHO-ABD', label: 'Échographie abdominale', price: 20000 },
  { code: 'ECHO-OBS', label: 'Échographie obstétricale', price: 20000 },
]
export const catalogOf = (kind: ExamKind) => (kind === 'lab' ? LAB_CATALOG : IMAGING_CATALOG)
export const findTest = (code: string) => [...LAB_CATALOG, ...IMAGING_CATALOG].find((t) => t.code === code)

export const referenceText = (t: CatalogTest) => (t.qualitative ? 'Négatif' : t.min !== undefined && t.max !== undefined ? `${t.min} – ${t.max}`.replace(/\./g, ',') : undefined)

export const WARDS = [
  { name: 'Médecine', dailyRate: 25000 }, { name: 'Maternité', dailyRate: 30000 },
  { name: 'Pédiatrie', dailyRate: 20000 }, { name: 'Soins intensifs', dailyRate: 45000 },
] as const

export const NURSING_CARES = [
  { label: 'Pansement', price: 3000 }, { label: 'Injection', price: 2000 }, { label: 'Perfusion', price: 5000 },
  { label: 'Nébulisation', price: 5000 }, { label: 'Sondage', price: 4000 },
]
export const EMERGENCY_FEES: Record<1 | 2 | 3 | 4, number> = { 1: 25000, 2: 20000, 3: 15000, 4: 10000 }
