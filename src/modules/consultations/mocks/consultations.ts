import type { Consultation } from '@/core/types'
import { DOCTORS, patientRef } from '@/mocks/shared'
import { daysFromNow } from '@/lib/format'

const [LOEMBA, MASSAMBA, GANGA] = DOCTORS

export const MOCK_CONSULTATIONS: Consultation[] = [
  { id: 'c1', appointmentId: 'r1', ...patientRef(0), doctorName: LOEMBA, date: daysFromNow(0, 8, 5), reason: 'Fièvre persistante', vitals: { temperatureC: 38.6, bloodPressure: '12/8', heartRate: 96 }, status: 'inProgress' },
  { id: 'c2', appointmentId: 'r8', ...patientRef(4), doctorName: LOEMBA, date: daysFromNow(-1, 10, 10), reason: 'Maux de tête récurrents', diagnosis: 'Migraine', status: 'completed', invoiceId: 'f1', prescriptionId: 'pr1' },
  { id: 'c3', appointmentId: 'r9', ...patientRef(6), doctorName: GANGA, date: daysFromNow(-1, 15, 10), reason: 'Douleurs thoraciques', diagnosis: 'Hypertension artérielle', status: 'followUp', invoiceId: 'f2', prescriptionId: 'pr2' },
  { id: 'c4', ...patientRef(1), doctorName: MASSAMBA, date: daysFromNow(-2, 9, 30), reason: 'Contrôle post-opératoire', diagnosis: 'Évolution favorable', status: 'completed', invoiceId: 'f3' },
  { id: 'c5', ...patientRef(9), doctorName: MASSAMBA, date: daysFromNow(-3, 11, 0), reason: 'Vaccination', diagnosis: 'RAS', status: 'completed', invoiceId: 'f5' },
  { id: 'c6', ...patientRef(3), doctorName: GANGA, date: daysFromNow(-3, 14, 40), reason: 'Suivi diabète', diagnosis: 'Diabète de type 2', status: 'followUp', invoiceId: 'f4', prescriptionId: 'pr3' },
  { id: 'c7', ...patientRef(7), doctorName: LOEMBA, date: daysFromNow(-4, 8, 50), reason: 'Toux chronique', diagnosis: 'Bronchite', status: 'completed', invoiceId: 'f6' },
]
