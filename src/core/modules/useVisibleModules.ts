import { useMemo } from 'react'
import { useAuth } from '@/core/auth/AuthContext'
import { useModules } from './ModulesContext'
import type { ModuleGroup, ModuleManifest } from './types'

export const GROUP_ORDER: ModuleGroup[] = ['Général', 'Clinique', 'Finance', 'Logistique', 'Gestion', 'Système']

/** Modules actifs ET autorisés pour l'utilisateur connecté, regroupés pour le menu. */
export function useVisibleModules() {
  const { can } = useAuth()
  const { enabledModules } = useModules()
  return useMemo(() => {
    const visible = enabledModules.filter((m) => can(m.requiredPermission))
    const groups = GROUP_ORDER
      .map((group) => ({ group, modules: visible.filter((m) => m.group === group) }))
      .filter((g) => g.modules.length > 0)
    return { visible, groups }
  }, [enabledModules, can])
}

export const modulePath = (m: ModuleManifest, sub = '') => (sub ? `${m.basePath}/${sub}` : m.basePath)
