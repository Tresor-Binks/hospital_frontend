import type { Role, RoleId, User } from '@/core/types'
import { simulateLatency } from '@/core/api/client'
import { newId } from '@/core/api/mockDb'
import { getCurrentActor } from '@/core/auth/actor'
import { ROLES } from '@/core/auth/roles'
import { loadUsers, saveUsers } from '@/core/auth/userStore'
import { requirePermission } from '@/core/auth/guard'
import { generateTempCode } from '@/core/auth/passwordPolicy'
import { loadCredentials, updateCredential } from '@/core/auth/credentialStore'
import { recordAudit } from '@/mocks/audit'

export interface NewUserInput { fullName: string; email: string; roleId: RoleId }
export type UserRow = User & { pendingFirstLogin: boolean }

// Services simulés. Plus tard : /api/users/ et /api/roles/
export const userService = {
  listUsers: (): Promise<UserRow[]> => simulateLatency(loadUsers().map((u) => ({ ...u, pendingFirstLogin: !!loadCredentials()[u.id]?.mustChange }))),
  listRoles: (): Promise<Role[]> => simulateLatency(ROLES),

  /** Crée le compte avec un code temporaire, affiché une seule fois à l'administrateur. */
  async create(input: NewUserInput): Promise<{ user: User; tempCode: string }> {
    requirePermission('users:manage')
    const users = loadUsers()
    if (users.some((u) => u.email.toLowerCase() === input.email.toLowerCase())) throw new Error('Un compte utilise déjà ce courriel.')
    const user: User = { id: newId('u'), fullName: input.fullName.trim(), email: input.email.trim(), roleId: input.roleId, active: true }
    saveUsers([...users, user])
    const tempCode = generateTempCode()
    updateCredential(user.id, { password: tempCode, mustChange: true, failedAttempts: 0, lockedUntil: undefined })
    recordAudit('create', 'users', `Compte ${user.fullName}`)
    return simulateLatency({ user, tempCode }, 300)
  },

  async setActive({ id, active }: { id: string; active: boolean }): Promise<void> {
    requirePermission('users:manage')
    if (id === getCurrentActor()?.id) throw new Error('Vous ne pouvez pas désactiver votre propre compte.')
    const users = loadUsers()
    const target = users.find((u) => u.id === id)
    if (!target) throw new Error('Utilisateur introuvable.')
    saveUsers(users.map((u) => (u.id === id ? { ...u, active } : u)))
    recordAudit('update', 'users', `Compte ${target.fullName} ${active ? 'activé' : 'désactivé'}`)
    await simulateLatency(null, 200)
  },

  async changeRole({ id, roleId }: { id: string; roleId: RoleId }): Promise<void> {
    requirePermission('users:manage')
    if (id === getCurrentActor()?.id) throw new Error('Vous ne pouvez pas modifier votre propre profil.')
    const users = loadUsers()
    const target = users.find((u) => u.id === id)
    if (!target) throw new Error('Utilisateur introuvable.')
    saveUsers(users.map((u) => (u.id === id ? { ...u, roleId } : u)))
    recordAudit('update', 'users', `Profil de ${target.fullName} modifié`)
    await simulateLatency(null, 200)
  },

  /** Nouveau code temporaire : l'utilisateur devra redéfinir son mot de passe à sa prochaine connexion. */
  async resetPassword(id: string): Promise<{ tempCode: string; fullName: string }> {
    requirePermission('users:manage')
    if (id === getCurrentActor()?.id) throw new Error('Utilisez « Changer mon mot de passe » pour votre propre compte.')
    const target = loadUsers().find((u) => u.id === id)
    if (!target) throw new Error('Utilisateur introuvable.')
    const tempCode = generateTempCode()
    updateCredential(id, { password: tempCode, mustChange: true, failedAttempts: 0, lockedUntil: undefined })
    recordAudit('update', 'users', `Mot de passe de ${target.fullName} réinitialisé`)
    return simulateLatency({ tempCode, fullName: target.fullName }, 250)
  },
}
