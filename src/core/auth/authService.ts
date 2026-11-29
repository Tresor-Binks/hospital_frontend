import type { User } from '@/core/types'
import { simulateLatency } from '@/core/api/client'
import { recordAudit } from '@/mocks/audit'
import { setCurrentActor } from './actor'
import { loadCredentials, updateCredential } from './credentialStore'
import { validateNewPassword } from './passwordPolicy'
import { loadUsers, saveUsers } from './userStore'

export type LoginResult = { status: 'ok'; user: User } | { status: 'mustChange'; user: User }
const MAX_ATTEMPTS = 5
const LOCK_SECONDS = 60

function findActiveUser(userId: string): User {
  const user = loadUsers().find((u) => u.id === userId)
  if (!user || !user.active) throw new Error('Ce compte est désactivé.')
  return user
}

/** Ouvre la session : mémorise l'utilisateur, met à jour sa dernière connexion et trace l'événement. */
function startSession(user: User): User {
  const updated = { ...user, lastLoginAt: new Date().toISOString() }
  saveUsers(loadUsers().map((u) => (u.id === user.id ? updated : u)))
  setCurrentActor(updated)
  recordAudit('login', 'users', 'Connexion')
  return updated
}

// Service simulé. Plus tard : /api/auth/login/, /api/auth/first-login/, /api/auth/change-password/
export const authService = {
  async authenticate(userId: string, password: string): Promise<LoginResult> {
    await simulateLatency(null, 450)
    const user = findActiveUser(userId)
    const cred = loadCredentials()[userId]
    if (!cred) throw new Error('Identifiants invalides.')
    if (cred.lockedUntil && cred.lockedUntil > Date.now()) {
      throw new Error(`Compte temporairement verrouillé. Réessayez dans ${Math.ceil((cred.lockedUntil - Date.now()) / 1000)} s.`)
    }
    if (password !== cred.password) {
      const attempts = cred.failedAttempts + 1
      if (attempts >= MAX_ATTEMPTS) {
        updateCredential(userId, { failedAttempts: 0, lockedUntil: Date.now() + LOCK_SECONDS * 1000 })
        throw new Error(`Trop de tentatives : compte verrouillé pendant ${LOCK_SECONDS} secondes.`)
      }
      updateCredential(userId, { failedAttempts: attempts })
      const left = MAX_ATTEMPTS - attempts
      throw new Error(`Code incorrect. ${left} tentative${left > 1 ? 's' : ''} restante${left > 1 ? 's' : ''}.`)
    }
    updateCredential(userId, { failedAttempts: 0, lockedUntil: undefined })
    if (cred.mustChange) return { status: 'mustChange', user }
    return { status: 'ok', user: startSession(user) }
  },

  /** Première connexion : le code temporaire est revérifié, puis l'utilisateur définit son mot de passe. */
  async completeFirstLogin({ userId, tempCode, password, confirm }: { userId: string; tempCode: string; password: string; confirm: string }): Promise<User> {
    await simulateLatency(null, 350)
    const user = findActiveUser(userId)
    const cred = loadCredentials()[userId]
    if (!cred?.mustChange || cred.password !== tempCode) throw new Error('Le code temporaire n’est plus valide. Reconnectez-vous.')
    const error = validateNewPassword(password, confirm, tempCode)
    if (error) throw new Error(error)
    updateCredential(userId, { password, mustChange: false })
    const started = startSession(user)
    recordAudit('update', 'users', 'Mot de passe défini à la première connexion')
    return started
  },

  async changePassword({ userId, current, password, confirm }: { userId: string; current: string; password: string; confirm: string }): Promise<void> {
    await simulateLatency(null, 350)
    const cred = loadCredentials()[userId]
    if (!cred || cred.password !== current) throw new Error('Le mot de passe actuel est incorrect.')
    const error = validateNewPassword(password, confirm, current)
    if (error) throw new Error(error)
    updateCredential(userId, { password })
    recordAudit('update', 'users', 'Mot de passe modifié')
  },
}
