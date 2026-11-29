import type { Appointment } from '@/core/types'
import { simulateLatency } from '@/core/api/client'
import { newId } from '@/core/api/mockDb'
import { requirePermission } from '@/core/auth/guard'
import { db } from '@/mocks/db'
import { recordAudit } from '@/mocks/audit'
import { doctorScope } from '@/mocks/scope'
import { isOnLeave } from '@/modules/hr/services/hrService'
import { hasActiveAdmission } from '@/modules/reception/services/admissionService'

export interface NewAppointmentInput { patientId: string; service: string; doctorName: string; scheduledAt: string; reason: string }

const visible = () => {
  const doctor = doctorScope()
  return db.appointments.all().filter((a) => !doctor || a.doctorName === doctor)
}
const byArrival = (a: Appointment, b: Appointment) => (a.checkedInAt ?? a.scheduledAt).localeCompare(b.checkedInAt ?? b.scheduledAt)

// Service simulé. Plus tard : /api/appointments/ (+ actions check-in, cancel) et /api/appointments/queue/
export const appointmentService = {
  list: (): Promise<Appointment[]> => simulateLatency(visible().sort((a, b) => b.scheduledAt.localeCompare(a.scheduledAt))),

  /** Patients arrivés, dans l'ordre d'arrivée (un médecin ne voit que sa propre file). */
  queue: (): Promise<Appointment[]> =>
    simulateLatency(visible().filter((a) => a.status === 'checkedIn' || a.status === 'inConsultation').sort(byArrival)),

  async create(input: NewAppointmentInput): Promise<Appointment> {
    requirePermission('appointments:manage')
    const patient = db.patients.get(input.patientId)
    if (!patient || patient.status !== 'active') throw new Error('Patient introuvable ou archivé.')
    const when = new Date(input.scheduledAt)
    if (Number.isNaN(when.getTime()) || when.getTime() < Date.now() - 5 * 60_000) throw new Error('La date du rendez-vous est déjà passée.')
    if (isOnLeave(input.doctorName, when.toISOString())) throw new Error(`${input.doctorName} est en congé à cette date.`)
    const clash = db.appointments.all().find(
      (a) => a.doctorName === input.doctorName && a.status !== 'cancelled' && a.status !== 'done'
        && Math.abs(new Date(a.scheduledAt).getTime() - when.getTime()) < 20 * 60_000,
    )
    if (clash) throw new Error(`${input.doctorName} a déjà un rendez-vous à cette heure.`)
    const appointment = db.appointments.insert({
      id: newId('r'), patientId: patient.id, patientName: `${patient.lastName.toUpperCase()} ${patient.firstName}`,
      doctorName: input.doctorName, service: input.service, scheduledAt: when.toISOString(), status: 'scheduled', reason: input.reason,
    })
    recordAudit('create', 'appointments', `Rendez-vous de ${appointment.patientName} avec ${input.doctorName}`)
    return simulateLatency(appointment, 300)
  },

  /** Enregistre l'arrivée : le patient passe dans la file d'attente et une admission est créée. */
  async checkIn(id: string): Promise<Appointment> {
    requirePermission('appointments:manage')
    const appointment = db.appointments.get(id)
    if (!appointment || appointment.status !== 'scheduled') throw new Error('Ce rendez-vous ne peut plus être enregistré.')
    if (hasActiveAdmission(appointment.patientId)) throw new Error('Ce patient est déjà admis ou en attente.')
    const now = new Date().toISOString()
    const updated = db.appointments.update(id, { status: 'checkedIn', checkedInAt: now })
    db.admissions.insert({
      id: newId('a'), appointmentId: id, patientId: appointment.patientId, patientName: appointment.patientName,
      service: appointment.service, reason: appointment.reason ?? 'Rendez-vous', arrivedAt: now, status: 'waiting',
    })
    recordAudit('update', 'appointments', `Arrivée de ${appointment.patientName}`)
    return simulateLatency(updated, 250)
  },

  async cancel(id: string): Promise<void> {
    requirePermission('appointments:manage')
    const appointment = db.appointments.get(id)
    if (!appointment || (appointment.status !== 'scheduled' && appointment.status !== 'checkedIn')) {
      throw new Error('Ce rendez-vous ne peut plus être annulé.')
    }
    db.appointments.update(id, { status: 'cancelled' })
    db.admissions.all().filter((a) => a.appointmentId === id && a.status === 'waiting')
      .forEach((a) => db.admissions.update(a.id, { status: 'discharged' }))
    recordAudit('delete', 'appointments', `Rendez-vous de ${appointment.patientName} annulé`)
    await simulateLatency(null, 250)
  },
}
