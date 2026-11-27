import type { AuditLogEntry, ModuleId } from '@/core/types'
import { getCurrentActor } from '@/core/auth/actor'
import { getRole } from '@/core/auth/roles'
import { newId } from '@/core/api/mockDb'
import { db } from './db'

/** Enregistre une action dans le journal d'audit (côté Django : fait automatiquement par le serveur). */
export function recordAudit(action: AuditLogEntry['action'], moduleId: ModuleId, target: string) {
  const actor = getCurrentActor()
  db.auditLog.insert({
    id: newId('au'),
    timestamp: new Date().toISOString(),
    userName: actor?.fullName ?? 'Système',
    roleLabel: actor ? getRole(actor.roleId).label : '—',
    action,
    moduleId,
    target,
  })
}
