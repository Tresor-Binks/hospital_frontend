import type { ModuleId, PermissionCode, Role, RoleId } from '@/core/types'

export const ALL_MODULE_IDS: ModuleId[] = [
  'dashboard', 'patients', 'reception', 'appointments', 'consultations', 'nursing',
  'billing', 'cashier', 'accounting', 'pharmacy', 'stocks', 'laboratory', 'imaging',
  'hospitalization', 'emergency', 'procurement', 'hr', 'administration', 'users',
  'audit', 'management',
]

const view = (...ids: ModuleId[]): PermissionCode[] => ids.map((id) => `${id}:view` as PermissionCode)
const manage = (...ids: ModuleId[]): PermissionCode[] =>
  ids.flatMap((id) => [`${id}:view`, `${id}:manage`] as PermissionCode[])

// Matrice de permissions SIMULÉE : elle ne protège que l'interface.
// Les mêmes règles devront être appliquées côté Django (DRF permissions).
export const ROLES: Role[] = [
  { id: 'director', label: 'Directeur', description: 'Vue d’ensemble de l’établissement, rapports et supervision (lecture seule).',
    permissions: view(...ALL_MODULE_IDS.filter((m) => m !== 'users' && m !== 'administration')) },
  { id: 'admin', label: 'Administrateur', description: 'Services, utilisateurs, permissions et ressources humaines.',
    permissions: [...manage('dashboard', 'administration', 'users', 'hr'), ...view('audit')] },
  { id: 'receptionist', label: 'Réceptionniste', description: 'Accueil, admissions, rendez-vous et dossiers patients.',
    permissions: [...view('dashboard'), ...manage('patients', 'reception', 'appointments')] },
  { id: 'doctor', label: 'Médecin', description: 'Consultations, prescriptions, hospitalisation et urgences.',
    permissions: [...view('dashboard', 'patients', 'appointments', 'laboratory', 'imaging', 'hospitalization'), ...manage('consultations', 'emergency'), 'hospitalization:order', 'emergency:decide'] },
  { id: 'nurse', label: 'Infirmier', description: 'Soins infirmiers, hospitalisation et triage des urgences.',
    permissions: [...view('dashboard', 'appointments'), ...manage('patients', 'nursing', 'hospitalization', 'emergency')] },
  { id: 'labTechnician', label: 'Laborantin', description: 'Analyses de laboratoire et examens d’imagerie.',
    permissions: [...view('dashboard', 'patients'), ...manage('laboratory', 'imaging')] },
  { id: 'pharmacist', label: 'Pharmacien', description: 'Dispensation, stocks et commandes.',
    permissions: [...view('dashboard'), ...manage('pharmacy', 'stocks', 'procurement')] },
  { id: 'cashier', label: 'Caissier', description: 'Encaissements et sessions de caisse.',
    permissions: [...view('dashboard', 'billing'), ...manage('cashier')] },
  { id: 'accountant', label: 'Comptable', description: 'Facturation, comptabilité et paiement des fournisseurs.',
    permissions: [...view('dashboard', 'cashier'), ...manage('billing', 'accounting', 'procurement')] },
  { id: 'auditor', label: 'Auditeur', description: 'Contrôle et traçabilité, en lecture seule.',
    permissions: view('dashboard', 'audit', 'accounting', 'billing', 'cashier', 'management', 'stocks', 'procurement') },
]

export const getRole = (id: RoleId): Role => ROLES.find((r) => r.id === id) ?? ROLES[0]
