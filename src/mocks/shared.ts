import { MOCK_PATIENTS } from '@/modules/patients/mocks/patients'

/** Référence patient fictive réutilisée par les autres jeux de données. */
export function patientRef(index: number) {
  const p = MOCK_PATIENTS[index % MOCK_PATIENTS.length]
  return { patientId: p.id, patientName: `${p.lastName.toUpperCase()} ${p.firstName}` }
}

export const SERVICES = ['Médecine générale', 'Pédiatrie', 'Gynécologie', 'Cardiologie'] as const

export const DOCTOR_DIRECTORY: { name: string; services: string[] }[] = [
  { name: 'Dr Patrick Loemba', services: ['Médecine générale'] },
  { name: 'Dr Sylvie Massamba', services: ['Pédiatrie', 'Gynécologie'] },
  { name: 'Dr Éric Ganga', services: ['Cardiologie'] },
]
export const DOCTORS = DOCTOR_DIRECTORY.map((d) => d.name)
export const doctorsForService = (service: string) => DOCTOR_DIRECTORY.filter((d) => d.services.includes(service)).map((d) => d.name)

/** Tarif de base d'une consultation selon le service (FCFA). */
export const CONSULTATION_FEES: Record<string, number> = {
  'Médecine générale': 10000, 'Pédiatrie': 10000, 'Gynécologie': 15000, 'Cardiologie': 15000,
}
