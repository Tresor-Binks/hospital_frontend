import { Outlet } from 'react-router-dom'
import { useAuth } from '@/core/auth/AuthContext'
import { AccessDeniedPage, ModuleDisabledPage } from '@/components/layout/StatusPages'
import type { ModuleManifest } from './types'
import { useModules } from './ModulesContext'

/** Bloque l'accès aux routes d'un module désactivé ou non autorisé (contrôle d'interface uniquement). */
export function ModuleGuard({ module }: { module: ModuleManifest }) {
  const { isEnabled } = useModules()
  const { can } = useAuth()
  if (!isEnabled(module.id)) return <ModuleDisabledPage />
  if (!can(module.requiredPermission)) return <AccessDeniedPage />
  return <Outlet />
}
