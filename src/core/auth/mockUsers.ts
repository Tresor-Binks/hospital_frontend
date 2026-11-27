import type { User } from '@/core/types'

// Utilisateurs fictifs de démonstration (aucun mot de passe : simple sélection de profil).
export const MOCK_USERS: User[] = [
  { id: 'u1', fullName: 'Dr Marie Okemba', email: 'direction@clinique.test', roleId: 'director', active: true },
  { id: 'u2', fullName: 'Joël Mabiala', email: 'admin@clinique.test', roleId: 'admin', active: true },
  { id: 'u3', fullName: 'Grâce Nzaba', email: 'accueil@clinique.test', roleId: 'receptionist', active: true },
  { id: 'u4', fullName: 'Dr Patrick Loemba', email: 'medecin@clinique.test', roleId: 'doctor', active: true },
  { id: 'u5', fullName: 'Sandrine Moukoko', email: 'infirmier@clinique.test', roleId: 'nurse', active: true },
  { id: 'u6', fullName: 'Hervé Tchicaya', email: 'labo@clinique.test', roleId: 'labTechnician', active: true },
  { id: 'u7', fullName: 'Christelle Bouanga', email: 'pharmacie@clinique.test', roleId: 'pharmacist', active: true },
  { id: 'u8', fullName: 'Rodrigue Makosso', email: 'caisse@clinique.test', roleId: 'cashier', active: true },
  { id: 'u9', fullName: 'Estelle Ndinga', email: 'compta@clinique.test', roleId: 'accountant', active: true },
  { id: 'u10', fullName: 'Armand Kimbembe', email: 'audit@clinique.test', roleId: 'auditor', active: false },
]
