import type { ModuleId, ModuleState } from '@/core/types'
import { readLocal, simulateLatency, writeLocal } from '@/core/api/client'
import { ALL_MODULE_IDS } from '@/core/auth/roles'

const STORAGE_KEY = 'hospital.moduleStates'

function load(): ModuleState[] {
  const saved = readLocal<ModuleState[]>(STORAGE_KEY, [])
  return ALL_MODULE_IDS.map((moduleId) => ({
    moduleId,
    enabled: saved.find((s) => s.moduleId === moduleId)?.enabled ?? true,
  }))
}

// Service simulé. Plus tard : GET/PATCH /api/administration/modules/
export const moduleService = {
  async list(): Promise<ModuleState[]> {
    return simulateLatency(load(), 150)
  },
  async setEnabled(moduleId: ModuleId, enabled: boolean): Promise<ModuleState[]> {
    const next = load().map((s) => (s.moduleId === moduleId ? { ...s, enabled } : s))
    writeLocal(STORAGE_KEY, next)
    return simulateLatency(next, 150)
  },
}
