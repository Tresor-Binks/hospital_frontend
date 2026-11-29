import type { ModuleId, ModuleState } from '@/core/types'
import { readLocal, simulateLatency, writeLocal } from '@/core/api/client'
import { ALL_MODULE_IDS } from '@/core/auth/roles'
import { requirePermission } from '@/core/auth/guard'
import { pendingWorkFor } from '@/mocks/moduleGuards'
import { recordAudit } from '@/mocks/audit'
import { CORE_MODULES, MODULE_LABELS, MODULE_REQUIRES, dependentsOf } from './dependencies'

const STORAGE_KEY = 'hospital.moduleStates'

function load(): ModuleState[] {
  const saved = readLocal<ModuleState[]>(STORAGE_KEY, [])
  return ALL_MODULE_IDS.map((moduleId) => ({
    moduleId,
    enabled: CORE_MODULES.includes(moduleId) || (saved.find((s) => s.moduleId === moduleId)?.enabled ?? true),
  }))
}
export const isModuleEnabledSync = (id: ModuleId) => load().find((s) => s.moduleId === id)?.enabled ?? false

/** Les services simulés refusent toute action sur un service désactivé. */
export function requireModule(id: ModuleId): void {
  if (!isModuleEnabledSync(id)) throw new Error(`Le service « ${MODULE_LABELS[id]} » n’est pas activé dans cet établissement.`)
}

// Service simulé. Plus tard : GET/PATCH /api/administration/modules/
export const moduleService = {
  async list(): Promise<ModuleState[]> {
    return simulateLatency(load(), 150)
  },
  async setEnabled(moduleId: ModuleId, enabled: boolean): Promise<ModuleState[]> {
    requirePermission('administration:manage')
    const states = load()
    if (CORE_MODULES.includes(moduleId)) throw new Error('Ce service est essentiel au fonctionnement de l’application.')
    const on = (id: ModuleId) => states.find((s) => s.moduleId === id)?.enabled
    if (enabled) {
      const missing = (MODULE_REQUIRES[moduleId] ?? []).filter((r) => !on(r))
      if (missing.length) throw new Error(`Activez d’abord : ${missing.map((m) => MODULE_LABELS[m]).join(', ')}.`)
    } else {
      const blockers = dependentsOf(moduleId).filter(on)
      if (blockers.length) throw new Error(`Désactivez d’abord les services qui en dépendent : ${blockers.map((m) => MODULE_LABELS[m]).join(', ')}.`)
      const pending = pendingWorkFor(moduleId)
      if (pending) throw new Error(`Impossible de désactiver ce service : ${pending}. Terminez-les d’abord.`)
    }
    const next = states.map((s) => (s.moduleId === moduleId ? { ...s, enabled } : s))
    writeLocal(STORAGE_KEY, next)
    recordAudit('update', 'administration', `Service ${MODULE_LABELS[moduleId]} ${enabled ? 'activé' : 'désactivé'}`)
    return simulateLatency(next, 150)
  },
}
