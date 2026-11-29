import { readLocal, writeLocal } from '@/core/api/client'
import { DEMO_PASSWORD } from './credentials'
import { MOCK_USERS } from './mockUsers'

export interface Credential {
  password: string
  /** true tant que l'utilisateur n'a pas défini son propre mot de passe (code temporaire en vigueur). */
  mustChange: boolean
  failedAttempts: number
  lockedUntil?: number
}
type Store = Record<string, Credential>
const KEY = 'hospital.credentials.v1'

// Simulation : en production, Django stocke uniquement un hachage du mot de passe.
export function loadCredentials(): Store {
  const saved = readLocal<Store | null>(KEY, null)
  if (saved) return saved
  const seed: Store = Object.fromEntries(MOCK_USERS.map((u) => [u.id, { password: DEMO_PASSWORD, mustChange: false, failedAttempts: 0 }]))
  writeLocal(KEY, seed)
  return seed
}
export const saveCredentials = (store: Store) => writeLocal(KEY, store)
export function updateCredential(userId: string, patch: Partial<Credential> | Credential) {
  const store = loadCredentials()
  store[userId] = { ...(store[userId] ?? { password: '', mustChange: true, failedAttempts: 0 }), ...patch }
  saveCredentials(store)
}
