import type { User } from '@/core/types'

// Utilisateur courant, lu par les services simulés (journal d'audit, filtrage par profil).
// Avec Django, cette information viendra du jeton de session.
let currentActor: User | null = null
export const setCurrentActor = (user: User | null) => { currentActor = user }
export const getCurrentActor = (): User | null => currentActor
