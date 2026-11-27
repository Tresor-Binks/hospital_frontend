import type { AuditLogEntry } from '@/core/types'
import { daysFromNow } from '@/lib/format'

type A = AuditLogEntry
const l = (i: number, days: number, h: number, m: number, userName: string, roleLabel: string, action: A['action'], moduleId: A['moduleId'], target: string): A =>
  ({ id: `au${i}`, timestamp: daysFromNow(days, h, m), userName, roleLabel, action, moduleId, target })

export const MOCK_AUDIT_LOG: AuditLogEntry[] = [
  l(1, 0, 8, 2, 'Rodrigue Makosso', 'Caissier', 'login', 'users', 'Connexion'),
  l(2, 0, 8, 14, 'Grâce Nzaba', 'Réceptionniste', 'create', 'patients', 'Dossier DOS-1012'),
  l(3, 0, 8, 40, 'Dr Patrick Loemba', 'Médecin', 'view', 'patients', 'Dossier DOS-1001'),
  l(4, 0, 9, 5, 'Dr Patrick Loemba', 'Médecin', 'create', 'consultations', 'Consultation c1'),
  l(5, -1, 11, 20, 'Christelle Bouanga', 'Pharmacien', 'update', 'pharmacy', 'Amoxicilline 500 mg : stock'),
  l(6, -1, 16, 45, 'Rodrigue Makosso', 'Caissier', 'update', 'cashier', 'Clôture de la session s2'),
  l(7, -2, 10, 30, 'Estelle Ndinga', 'Comptable', 'export', 'accounting', 'Journal des écritures'),
  l(8, -3, 14, 10, 'Joël Mabiala', 'Administrateur', 'update', 'administration', 'Activation du module Laboratoire'),
  l(9, -4, 9, 0, 'Grâce Nzaba', 'Réceptionniste', 'delete', 'appointments', 'Rendez-vous r9 annulé'),
]
