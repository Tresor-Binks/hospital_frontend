import type { DutyShift, Employee, LeaveRequest } from '@/core/types'
import { simulateLatency } from '@/core/api/client'
import { newId } from '@/core/api/mockDb'
import { getCurrentActor } from '@/core/auth/actor'
import { requirePermission } from '@/core/auth/guard'
import { db } from '@/mocks/db'
import { recordAudit } from '@/mocks/audit'

const day = (iso: string) => iso.slice(0, 10)

/** Vrai si la personne a un congé approuvé couvrant cette date (utilisé par les rendez-vous et les gardes). */
export function isOnLeave(fullName: string, isoDate: string): boolean {
  const emp = db.employees.all().find((e) => e.fullName === fullName)
  if (!emp) return false
  const d = day(isoDate)
  return db.leaves.all().some((l) => l.employeeId === emp.id && l.status === 'approved' && l.startDate <= d && d <= l.endDate)
}

// Services simulés. Plus tard : /api/employees/, /api/leaves/ (+ action decide), /api/shifts/
export const hrService = {
  listEmployees: (): Promise<Employee[]> => simulateLatency(db.employees.all()),
  listLeaves: (): Promise<LeaveRequest[]> => simulateLatency(db.leaves.all().sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))),
  listShifts: (): Promise<DutyShift[]> => simulateLatency(db.shifts.all().sort((a, b) => a.date.localeCompare(b.date))),

  async createEmployee(input: Omit<Employee, 'id' | 'status'>): Promise<Employee> {
    requirePermission('hr:manage')
    if (!input.fullName.trim() || !input.jobTitle.trim() || !input.department.trim()) throw new Error('Nom, fonction et service sont obligatoires.')
    const e = db.employees.insert({ ...input, fullName: input.fullName.trim(), id: newId('emp'), status: 'active' })
    recordAudit('create', 'hr', `Employé ${e.fullName}`)
    return simulateLatency(e, 250)
  },
  async setEmployeeStatus({ id, status }: { id: string; status: Employee['status'] }): Promise<void> {
    requirePermission('hr:manage')
    const e = db.employees.update(id, { status })
    recordAudit('update', 'hr', `${e.fullName} : ${status === 'left' ? 'départ enregistré' : 'réintégré'}`)
    await simulateLatency(null, 200)
  },

  async createLeave(input: { employeeId: string; type: LeaveRequest['type']; startDate: string; endDate: string; reason?: string }): Promise<LeaveRequest> {
    requirePermission('hr:manage')
    const emp = db.employees.get(input.employeeId)
    if (!emp || emp.status !== 'active') throw new Error('Employé introuvable ou parti.')
    if (!input.startDate || !input.endDate || input.endDate < input.startDate) throw new Error('La date de fin doit être postérieure à la date de début.')
    if (db.leaves.all().some((l) => l.employeeId === emp.id && l.status !== 'rejected' && l.startDate <= input.endDate && input.startDate <= l.endDate)) throw new Error('Cet employé a déjà un congé sur cette période.')
    const leave = db.leaves.insert({ ...input, id: newId('lv'), employeeName: emp.fullName, status: 'requested', requestedAt: new Date().toISOString() })
    recordAudit('create', 'hr', `Demande de congé de ${emp.fullName}`)
    return simulateLatency(leave, 250)
  },

  async decideLeave({ id, approve }: { id: string; approve: boolean }): Promise<LeaveRequest> {
    requirePermission('hr:manage')
    const leave = db.leaves.get(id)
    const emp = leave && db.employees.get(leave.employeeId)
    if (!leave || !emp || leave.status !== 'requested') throw new Error('Cette demande a déjà été traitée.')
    const actor = getCurrentActor()
    if (emp.userId && emp.userId === actor?.id) throw new Error('Vous ne pouvez pas décider de votre propre congé.')
    if (approve) {
      const clashes = db.appointments.all().filter((a) => a.doctorName === emp.fullName && a.status === 'scheduled' && day(a.scheduledAt) >= leave.startDate && day(a.scheduledAt) <= leave.endDate)
      if (clashes.length) throw new Error(`${emp.fullName} a ${clashes.length} rendez-vous planifié(s) sur cette période : annulez-les ou déplacez-les d’abord.`)
    }
    recordAudit('update', 'hr', `Congé de ${emp.fullName} ${approve ? 'approuvé' : 'refusé'}`)
    return simulateLatency(db.leaves.update(id, { status: approve ? 'approved' : 'rejected', decidedBy: actor?.fullName }), 250)
  },

  async createShift(input: { employeeId: string; date: string; shift: DutyShift['shift'] }): Promise<DutyShift> {
    requirePermission('hr:manage')
    const emp = db.employees.get(input.employeeId)
    if (!emp || emp.status !== 'active') throw new Error('Employé introuvable ou parti.')
    if (isOnLeave(emp.fullName, input.date)) throw new Error(`${emp.fullName} est en congé ce jour-là.`)
    if (db.shifts.all().some((s) => s.employeeId === emp.id && s.date === input.date)) throw new Error('Cet employé a déjà une garde ce jour-là.')
    const shift = db.shifts.insert({ ...input, id: newId('sh'), employeeName: emp.fullName, department: emp.department })
    recordAudit('create', 'hr', `Garde de ${emp.fullName} le ${input.date}`)
    return simulateLatency(shift, 250)
  },
}
