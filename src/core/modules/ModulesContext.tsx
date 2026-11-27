import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ModuleId, ModuleState } from '@/core/types'
import { moduleService } from './moduleService'
import { MODULES } from './registry'
import type { ModuleManifest } from './types'

interface ModulesContextValue {
  loading: boolean
  states: ModuleState[]
  isEnabled: (id: ModuleId) => boolean
  setEnabled: (id: ModuleId, enabled: boolean) => Promise<void>
  /** Modules actuellement actifs. */
  enabledModules: ModuleManifest[]
}

const ModulesContext = createContext<ModulesContextValue | null>(null)

export function ModulesProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const query = useQuery({ queryKey: ['module-states'], queryFn: moduleService.list })
  const mutation = useMutation({
    mutationFn: ({ id, enabled }: { id: ModuleId; enabled: boolean }) => moduleService.setEnabled(id, enabled),
    onSuccess: (states) => queryClient.setQueryData(['module-states'], states),
  })

  const states = useMemo(() => query.data ?? [], [query.data])

  const isEnabled = useCallback(
    (id: ModuleId) => {
      const manifest = MODULES.find((m) => m.id === id)
      if (manifest?.alwaysEnabled) return true
      return states.find((s) => s.moduleId === id)?.enabled ?? false
    },
    [states],
  )
  const setEnabled = useCallback(
    async (id: ModuleId, enabled: boolean) => {
      await mutation.mutateAsync({ id, enabled })
    },
    [mutation],
  )
  const enabledModules = useMemo(() => MODULES.filter((m) => isEnabled(m.id)), [isEnabled])

  const value = useMemo(
    () => ({ loading: query.isLoading, states, isEnabled, setEnabled, enabledModules }),
    [query.isLoading, states, isEnabled, setEnabled, enabledModules],
  )
  return <ModulesContext.Provider value={value}>{children}</ModulesContext.Provider>
}

export function useModules(): ModulesContextValue {
  const ctx = useContext(ModulesContext)
  if (!ctx) throw new Error('useModules doit être utilisé dans <ModulesProvider>')
  return ctx
}
