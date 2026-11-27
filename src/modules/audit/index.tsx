import { ShieldCheck } from 'lucide-react'
import { lazyPage } from '@/core/modules/lazyPage'
import type { ModuleManifest } from '@/core/modules/types'

export const auditModule: ModuleManifest = {
  id: 'audit',
  label: 'Audit et traçabilité',
  description: 'Journal des actions',
  icon: ShieldCheck,
  group: 'Système',
  basePath: '/audit',
  requiredPermission: 'audit:view',
  implemented: true,
  navItems: [{ label: 'Journal d’audit', path: '' }],
  routes: [{ index: true, element: lazyPage(() => import('./pages/AuditLogPage')) }],
}
