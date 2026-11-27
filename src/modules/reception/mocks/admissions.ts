import type { Admission } from '@/core/types'
import { patientRef } from '@/mocks/shared'
import { daysFromNow } from '@/lib/format'

export const MOCK_ADMISSIONS: Admission[] = [
  { id: 'a1', appointmentId: 'r1', ...patientRef(0), service: 'Médecine générale', reason: 'Fièvre persistante', arrivedAt: daysFromNow(0, 7, 50), status: 'admitted' },
  { id: 'a2', appointmentId: 'r2', ...patientRef(2), service: 'Pédiatrie', reason: 'Toux et difficultés respiratoires', arrivedAt: daysFromNow(0, 8, 10), status: 'waiting' },
  { id: 'a3', appointmentId: 'r3', ...patientRef(3), service: 'Médecine générale', reason: 'Contrôle tension', arrivedAt: daysFromNow(0, 8, 35), status: 'waiting' },
  { id: 'a4', appointmentId: 'r8', ...patientRef(4), service: 'Médecine générale', reason: 'Maux de tête récurrents', arrivedAt: daysFromNow(-1, 9, 50), status: 'discharged' },
  { id: 'a5', appointmentId: 'r9', ...patientRef(6), service: 'Cardiologie', reason: 'Douleurs thoraciques', arrivedAt: daysFromNow(-1, 14, 45), status: 'discharged' },
  { id: 'a6', ...patientRef(8), service: 'Médecine générale', reason: 'Douleurs abdominales', arrivedAt: daysFromNow(-1, 11, 0), status: 'discharged' },
]
