import type { ModuleId } from '@/core/types'

/** Services essentiels : le parcours patient ne fonctionne plus sans eux, ils ne peuvent pas être désactivés. */
export const CORE_MODULES: ModuleId[] = ['dashboard', 'patients', 'reception', 'appointments', 'consultations', 'billing', 'cashier', 'administration', 'users', 'audit']

/** Un service ne peut être activé que si ceux qu'il nécessite le sont. */
export const MODULE_REQUIRES: Partial<Record<ModuleId, ModuleId[]>> = {
  pharmacy: ['stocks'],
  procurement: ['stocks'],
}

export const MODULE_LABELS: Record<ModuleId, string> = {
  dashboard: 'Tableau de bord', patients: 'Patients', reception: 'Accueil et admissions', appointments: 'Rendez-vous et file d’attente',
  consultations: 'Consultations', nursing: 'Soins infirmiers', billing: 'Facturation', cashier: 'Caisse', accounting: 'Comptabilité',
  pharmacy: 'Pharmacie', stocks: 'Stocks', laboratory: 'Laboratoire', imaging: 'Imagerie', hospitalization: 'Hospitalisation',
  emergency: 'Urgences', procurement: 'Achats et fournisseurs', hr: 'Ressources humaines', administration: 'Administration',
  users: 'Utilisateurs et permissions', audit: 'Audit et traçabilité', management: 'Direction et rapports',
}

export const dependentsOf = (id: ModuleId): ModuleId[] =>
  (Object.entries(MODULE_REQUIRES) as [ModuleId, ModuleId[]][]).filter(([, req]) => req.includes(id)).map(([m]) => m)
