import type { AuditLogEntry } from '@/core/types'
import { simulateLatency } from '@/core/api/client'
import { db } from '@/mocks/db'

// Service simulé. Plus tard : GET /api/audit/logs/ (journal alimenté et protégé côté Django).
export const auditService = {
  list: (): Promise<AuditLogEntry[]> => simulateLatency(db.auditLog.all().sort((a, b) => b.timestamp.localeCompare(a.timestamp))),
}
