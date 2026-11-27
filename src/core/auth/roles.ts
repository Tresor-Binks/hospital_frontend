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
  {
    id: 'director', label: 'Directeur',
    description: 'Vue d’ensemble de l’établissement, rapports et supervision.',
    permissions: view(...ALL_MODULE_IDS.filter((m) => m !== 'users' && m !== 'administration')),
  },
  {
    id: 'admin', label: 'Administrateur',
    description: 'Configuration, modules, utilisateurs et permissions.',
    permissions: [...manage('dashboard', 'administration', 'users'), ...view('audit')],
  },
  {
    id: 'receptionist', label: 'Réceptionniste',
    description: 'Accueil, admissions, rendez-vous et dossiers patients.',
    permissions: [...view('dashboard'), ...manage('patients', 'reception', 'appointments')],
  },
  {
    id: 'doctor', label: 'Médecin',
    description: 'Consultations, prescriptions et suivi des patients.',
    permissions: [
      ...view('dashboard', 'patients', 'appointments', 'laboratory', 'imaging', 'hospitalization', 'emergency'),
      ...manage('consultations'),
    ],
  },
  {
    id: 'nurse', label: 'Infirmier',
    description: 'Soins infirmiers, hospitalisation et urgences.',
    permissions: [
      ...view('dashboard', 'patients', 'appointments'),
      ...manage('nursing', 'hospitalization', 'emergency'),
    ],
  },
  {
    id: 'labTechnician', label: 'Laborantin',
    description: 'Analyses de laboratoire et imagerie.',
    permissions: [...view('dashboard', 'patients'), ...manage('laboratory', 'imaging')],
  },
  {
    id: 'pharmacist', label: 'Pharmacien',
    description: 'Dispensation, produits et stocks.',
    permissions: [...view('dashboard'), ...manage('pharmacy', 'stocks')],
  },
  {
    id: 'cashier', label: 'Caissier',
    description: 'Encaissements et sessions de caisse.',
    permissions: [...view('dashboard', 'billing'), ...manage('cashier')],
  },
  {
    id: 'accountant', label: 'Comptable',
    description: 'Facturation, comptabilité et achats.',
    permissions: [...view('dashboard', 'cashier', 'procurement'), ...manage('billing', 'accounting')],
  },
  {
    id: 'auditor', label: 'Auditeur',
    description: 'Contrôle et traçabilité, en lecture seule.',
    permissions: view('dashboard', 'audit', 'accounting', 'billing', 'cashier', 'management'),
  },
]

export const getRole = (id: RoleId): Role => ROLES.find((r) => r.id === id) ?? ROLES[0]
