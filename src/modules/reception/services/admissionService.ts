import type { Admission, Appointment } from '@/core/types'
import { simulateLatency } from '@/core/api/client'
import { newId } from '@/core/api/mockDb'
import { requirePermission } from '@/core/auth/guard'
import { isOnLeave } from '@/modules/hr/services/hrService'
import { db } from '@/mocks/db'
import { recordAudit } from '@/mocks/audit'

export interface NewAdmissionInput { patientId: string; service: string; doctorName: string; reason: string }

/** Une admission est « active » tant que le patient n'est pas sorti. */
export const hasActiveAdmission = (patientId: string) =>
  db.admissions.all().some((a) => a.patientId === patientId && a.status !== 'discharged')

// Service simulé. Plus tard : GET/POST /api/admissions/
export const admissionService = {
  list: (): Promise<Admission[]> => simulateLatency(db.admissions.all().sort((a, b) => b.arrivedAt.localeCompare(a.arrivedAt))),

  /** Arrivée sans rendez-vous : crée l'admission ET place le patient dans la file du médecin. */
  async createWalkIn(input: NewAdmissionInput): Promise<Admission> {
    requirePermission('reception:manage')
    if (isOnLeave(input.doctorName, new Date().toISOString())) throw new Error(`${input.doctorName} est en congé aujourd’hui.`)
    const patient = db.patients.get(input.patientId)
    if (!patient || patient.status !== 'active') throw new Error('Patient introuvable ou archivé.')
    if (hasActiveAdmission(patient.id)) throw new Error('Ce patient est déjà admis ou en attente.')
    const now = new Date().toISOString()
    const patientName = `${patient.lastName.toUpperCase()} ${patient.firstName}`
    const appointment: Appointment = db.appointments.insert({
      id: newId('r'), patientId: patient.id, patientName, doctorName: input.doctorName, service: input.service,
      scheduledAt: now, checkedInAt: now, status: 'checkedIn', reason: input.reason, walkIn: true,
    })
    const admission = db.admissions.insert({
      id: newId('a'), appointmentId: appointment.id, patientId: patient.id, patientName,
      service: input.service, reason: input.reason, arrivedAt: now, status: 'waiting',
    })
    recordAudit('create', 'reception', `Admission de ${patientName} (${input.service})`)
    return simulateLatency(admission, 300)
  },
}
