import type { Appointment } from '@/core/types'
import { DOCTORS, patientRef } from '@/mocks/shared'
import { daysFromNow } from '@/lib/format'

const [LOEMBA, MASSAMBA, GANGA] = DOCTORS

export const MOCK_APPOINTMENTS: Appointment[] = [
  { id: 'r1', ...patientRef(0), doctorName: LOEMBA, service: 'Médecine générale', scheduledAt: daysFromNow(0, 8, 0), status: 'inConsultation', reason: 'Fièvre persistante', checkedInAt: daysFromNow(0, 7, 50) },
  { id: 'r2', ...patientRef(2), doctorName: MASSAMBA, service: 'Pédiatrie', scheduledAt: daysFromNow(0, 8, 30), status: 'checkedIn', reason: 'Toux et difficultés respiratoires', checkedInAt: daysFromNow(0, 8, 10) },
  { id: 'r3', ...patientRef(3), doctorName: LOEMBA, service: 'Médecine générale', scheduledAt: daysFromNow(0, 9, 0), status: 'checkedIn', reason: 'Contrôle tension', checkedInAt: daysFromNow(0, 8, 35) },
  { id: 'r4', ...patientRef(5), doctorName: MASSAMBA, service: 'Gynécologie', scheduledAt: daysFromNow(0, 10, 30), status: 'scheduled', reason: 'Suivi de grossesse' },
  { id: 'r5', ...patientRef(7), doctorName: LOEMBA, service: 'Médecine générale', scheduledAt: daysFromNow(0, 11, 0), status: 'scheduled', reason: 'Résultats d’analyses' },
  { id: 'r6', ...patientRef(9), doctorName: MASSAMBA, service: 'Pédiatrie', scheduledAt: daysFromNow(1, 9, 0), status: 'scheduled', reason: 'Vaccin de rappel' },
  { id: 'r7', ...patientRef(10), doctorName: GANGA, service: 'Cardiologie', scheduledAt: daysFromNow(1, 14, 0), status: 'scheduled', reason: 'Bilan cardiaque' },
  { id: 'r8', ...patientRef(4), doctorName: LOEMBA, service: 'Médecine générale', scheduledAt: daysFromNow(-1, 10, 0), status: 'done', reason: 'Maux de tête récurrents' },
  { id: 'r9', ...patientRef(6), doctorName: GANGA, service: 'Cardiologie', scheduledAt: daysFromNow(-1, 15, 0), status: 'done', reason: 'Douleurs thoraciques' },
  { id: 'r10', ...patientRef(8), doctorName: GANGA, service: 'Cardiologie', scheduledAt: daysFromNow(-2, 10, 0), status: 'cancelled', reason: 'Palpitations' },
]
