import type { CareRecord, Vitals } from '@/core/types'
import { simulateLatency } from '@/core/api/client'
import { newId } from '@/core/api/mockDb'
import { getCurrentActor } from '@/core/auth/actor'
import { requirePermission } from '@/core/auth/guard'
import { requireModule, isModuleEnabledSync } from '@/core/modules/moduleService'
import { db } from '@/mocks/db'
import { recordAudit } from '@/mocks/audit'
import { NURSING_CARES } from '@/modules/exams/catalog'

export interface CareTarget { kind: 'stay' | 'emergency'; id: string }
export interface UnderCare { key: string; target: CareTarget; patientId: string; patientName: string; place: string; since: string }

function resolveTarget(t: CareTarget) {
  if (t.kind === 'stay') {
    const s = db.stays.get(t.id)
    if (!s || s.status !== 'active') throw new Error('Ce patient n’est plus hospitalisé.')
    return { patientId: s.patientId, patientName: s.patientName, stayId: s.id }
  }
  const c = db.emergencyCases.get(t.id)
  if (!c || c.status === 'closed') throw new Error('Ce patient n’est plus aux urgences.')
  return { patientId: c.patientId, patientName: c.patientName, emergencyId: c.id }
}

// Service simulé. Plus tard : /api/care-records/
export const nursingService = {
  /** Patients actuellement pris en charge (hospitalisés ou aux urgences), selon les services activés. */
  async listUnderCare(): Promise<UnderCare[]> {
    const beds = db.beds.all()
    const stays: UnderCare[] = isModuleEnabledSync('hospitalization') ? db.stays.all().filter((s) => s.status === 'active').map((s) => ({
      key: `s-${s.id}`, target: { kind: 'stay', id: s.id }, patientId: s.patientId, patientName: s.patientName, place: `${s.ward} · lit ${beds.find((b) => b.id === s.bedId)?.label ?? '?'}`, since: s.admittedAt ?? s.requestedAt })) : []
    const er: UnderCare[] = isModuleEnabledSync('emergency') ? db.emergencyCases.all().filter((c) => c.status !== 'closed').map((c) => ({
      key: `e-${c.id}`, target: { kind: 'emergency', id: c.id }, patientId: c.patientId, patientName: c.patientName, place: `Urgences · niveau ${c.triage}`, since: c.arrivedAt })) : []
    return simulateLatency([...stays, ...er])
  },
  listRecords: (patientId: string): Promise<CareRecord[]> =>
    simulateLatency(db.careRecords.all().filter((r) => r.patientId === patientId).sort((a, b) => b.recordedAt.localeCompare(a.recordedAt)), 150),

  async addVitals({ target, vitals, notes }: { target: CareTarget; vitals: Vitals; notes?: string }): Promise<CareRecord> {
    requirePermission('nursing:manage'); requireModule('nursing')
    const t = resolveTarget(target)
    const { temperatureC: temp, heartRate: hr, weightKg: kg } = vitals
    if (temp === undefined && hr === undefined && !vitals.bloodPressure && kg === undefined) throw new Error('Saisissez au moins une constante.')
    if (temp !== undefined && (temp < 30 || temp > 45)) throw new Error('Température invraisemblable (30–45 °C).')
    if (hr !== undefined && (hr < 20 || hr > 250)) throw new Error('Pouls invraisemblable (20–250 bpm).')
    const record = db.careRecords.insert({ id: newId('cr'), ...t, kind: 'vitals', recordedAt: new Date().toISOString(), recordedBy: getCurrentActor()?.fullName ?? '', vitals, notes })
    recordAudit('create', 'nursing', `Constantes de ${t.patientName}`)
    return simulateLatency(record, 250)
  },

  /** Soin facturable : le prix vient du catalogue et sera ajouté à la facture de sortie. */
  async addCare({ target, careLabel, notes }: { target: CareTarget; careLabel: string; notes?: string }): Promise<CareRecord> {
    requirePermission('nursing:manage'); requireModule('nursing')
    const t = resolveTarget(target)
    const care = NURSING_CARES.find((c) => c.label === careLabel)
    if (!care) throw new Error('Soin inconnu.')
    const record = db.careRecords.insert({ id: newId('cr'), ...t, kind: 'care', recordedAt: new Date().toISOString(), recordedBy: getCurrentActor()?.fullName ?? '', careLabel: care.label, price: care.price, billed: false, notes })
    recordAudit('create', 'nursing', `Soin « ${care.label} » pour ${t.patientName}`)
    return simulateLatency(record, 250)
  },
}
