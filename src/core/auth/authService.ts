import type { User } from '@/core/types'
import { simulateLatency } from '@/core/api/client'
import { recordAudit } from '@/mocks/audit'
import { setCurrentActor } from './actor'
import { DEMO_PASSWORD } from './credentials'
import { loadUsers, saveUsers } from './userStore'

// Service simulé. Plus tard : POST /api/auth/login/
export const authService = {
  async authenticate(userId: string, password: string): Promise<User> {
    await simulateLatency(null, 500)
    const user = loadUsers().find((u) => u.id === userId)
    if (!user || !user.active) throw new Error('Ce compte est désactivé.')
    if (password !== DEMO_PASSWORD) throw new Error('Code incorrect. Veuillez réessayer.')
    const updated = { ...user, lastLoginAt: new Date().toISOString() }
    saveUsers(loadUsers().map((u) => (u.id === userId ? updated : u)))
    setCurrentActor(updated)
    recordAudit('login', 'users', 'Connexion')
    return updated
  },
}
