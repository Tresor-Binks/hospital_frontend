import type { Patient } from '@/core/types'
import { simulateLatency } from '@/core/api/client'
import { newId, nextNumber } from '@/core/api/mockDb'
import { requirePermission } from '@/core/auth/guard'
import { db } from '@/mocks/db'
import { recordAudit } from '@/mocks/audit'

export type PatientInput = Omit<Patient, 'id' | 'recordNumber' | 'status' | 'createdAt'>

// Service simulé. Plus tard : GET/POST /api/patients/, PATCH /api/patients/{id}/
export const patientService = {
  list: (): Promise<Patient[]> => simulateLatency(db.patients.all()),

  async create(input: PatientInput): Promise<Patient> {
    requirePermission('patients:manage')
    const duplicate = db.patients.all().find(
      (p) => p.lastName.toLowerCase() === input.lastName.toLowerCase()
        && p.firstName.toLowerCase() === input.firstName.toLowerCase() && p.birthDate === input.birthDate,
    )
    if (duplicate) throw new Error(`Un patient identique existe déjà (${duplicate.recordNumber}).`)
    const patient = db.patients.insert({
      ...input, id: newId('p'), status: 'active', createdAt: new Date().toISOString(),
      recordNumber: nextNumber('DOS', db.patients.all().map((p) => p.recordNumber)),
    })
    recordAudit('create', 'patients', `Dossier ${patient.recordNumber}`)
    return simulateLatency(patient, 300)
  },

  async update({ id, input }: { id: string; input: PatientInput }): Promise<Patient> {
    requirePermission('patients:manage')
    const patient = db.patients.update(id, input)
    recordAudit('update', 'patients', `Dossier ${patient.recordNumber}`)
    return simulateLatency(patient, 250)
  },

  async setArchived({ id, archived }: { id: string; archived: boolean }): Promise<void> {
    requirePermission('patients:manage')
    const patient = db.patients.update(id, { status: archived ? 'archived' : 'active' })
    recordAudit('update', 'patients', `Dossier ${patient.recordNumber} ${archived ? 'archivé' : 'restauré'}`)
    await simulateLatency(null, 250)
  },
}
