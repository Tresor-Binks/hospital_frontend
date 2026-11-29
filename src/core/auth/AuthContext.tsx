import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import type { PermissionCode, Role, User } from '@/core/types'
import { readLocal, writeLocal } from '@/core/api/client'
import { setCurrentActor } from './actor'
import { authService } from './authService'
import { getRole } from './roles'
import { loadUsers } from './userStore'

const STORAGE_KEY = 'hospital.currentUserId'

interface AuthContextValue {
  user: User | null
  role: Role | null
  /** Contrôle d'affichage uniquement : la vraie vérification sera faite par Django. */
  can: (permission: PermissionCode) => boolean
  /** Rejette avec un message lisible si le code est incorrect. 'mustChange' : mot de passe temporaire à remplacer. */
  login: (userId: string, password: string) => Promise<'ok' | 'mustChange'>
  completeFirstLogin: (input: { userId: string; tempCode: string; password: string; confirm: string }) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null>(() => readLocal<string | null>(STORAGE_KEY, null))

  const user = useMemo(() => {
    const found = loadUsers().find((u) => u.id === userId && u.active) ?? null
    setCurrentActor(found)
    return found
  }, [userId])
  const role = user ? getRole(user.roleId) : null

  const can = useCallback(
    (permission: PermissionCode) => (role ? role.permissions.includes(permission) : false),
    [role],
  )
  const login = useCallback(async (id: string, password: string) => {
    const result = await authService.authenticate(id, password)
    if (result.status === 'mustChange') return 'mustChange' as const
    writeLocal(STORAGE_KEY, id)
    setUserId(id)
    return 'ok' as const
  }, [])
  const completeFirstLogin = useCallback(async (input: { userId: string; tempCode: string; password: string; confirm: string }) => {
    await authService.completeFirstLogin(input)
    writeLocal(STORAGE_KEY, input.userId)
    setUserId(input.userId)
  }, [])
  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    setCurrentActor(null)
    setUserId(null)
  }, [])

  const value = useMemo(() => ({ user, role, can, login, completeFirstLogin, logout }), [user, role, can, login, completeFirstLogin, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth doit être utilisé dans <AuthProvider>')
  return ctx
}

export function usePermission(permission: PermissionCode): boolean {
  return useAuth().can(permission)
}
