import type { Role, RoleId, User } from '@/core/types'
import { simulateLatency } from '@/core/api/client'
import { newId } from '@/core/api/mockDb'
import { getCurrentActor } from '@/core/auth/actor'
import { ROLES } from '@/core/auth/roles'
import { loadUsers, saveUsers } from '@/core/auth/userStore'
import { recordAudit } from '@/mocks/audit'

export interface NewUserInput { fullName: string; email: string; roleId: RoleId }

// Services simulés. Plus tard : /api/users/ et /api/roles/
export const userService = {
  listUsers: (): Promise<User[]> => simulateLatency(loadUsers()),
  listRoles: (): Promise<Role[]> => simulateLatency(ROLES),

  async create(input: NewUserInput): Promise<User> {
    const users = loadUsers()
    if (users.some((u) => u.email.toLowerCase() === input.email.toLowerCase())) throw new Error('Un compte utilise déjà ce courriel.')
    const user: User = { id: newId('u'), fullName: input.fullName.trim(), email: input.email.trim(), roleId: input.roleId, active: true }
    saveUsers([...users, user])
    recordAudit('create', 'users', `Compte ${user.fullName}`)
    return simulateLatency(user, 300)
  },

  async setActive({ id, active }: { id: string; active: boolean }): Promise<void> {
    if (id === getCurrentActor()?.id) throw new Error('Vous ne pouvez pas désactiver votre propre compte.')
    const users = loadUsers()
    const target = users.find((u) => u.id === id)
    if (!target) throw new Error('Utilisateur introuvable.')
    saveUsers(users.map((u) => (u.id === id ? { ...u, active } : u)))
    recordAudit('update', 'users', `Compte ${target.fullName} ${active ? 'activé' : 'désactivé'}`)
    await simulateLatency(null, 200)
  },

  async changeRole({ id, roleId }: { id: string; roleId: RoleId }): Promise<void> {
    if (id === getCurrentActor()?.id) throw new Error('Vous ne pouvez pas modifier votre propre profil.')
    const users = loadUsers()
    const target = users.find((u) => u.id === id)
    if (!target) throw new Error('Utilisateur introuvable.')
    saveUsers(users.map((u) => (u.id === id ? { ...u, roleId } : u)))
    recordAudit('update', 'users', `Profil de ${target.fullName} modifié`)
    await simulateLatency(null, 200)
  },
}
