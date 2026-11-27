import type { LucideIcon } from 'lucide-react'
import type { ModuleGroup, ModuleManifest } from './types'
import type { ModuleId, PermissionCode } from '@/core/types'
import { ModulePlaceholderPage } from '@/components/layout/ModulePlaceholderPage'

interface PlaceholderConfig {
  id: ModuleId
  label: string
  description: string
  icon: LucideIcon
  group: ModuleGroup
  basePath: string
  /** Fonctionnalités prévues, affichées honnêtement comme « à venir ». */
  plannedFeatures: string[]
}

/** Prépare un module dont la structure existe mais dont les pages restent à développer. */
export function createPlaceholderModule(config: PlaceholderConfig): ModuleManifest {
  const { plannedFeatures, ...base } = config
  return {
    ...base,
    requiredPermission: `${config.id}:view` as PermissionCode,
    implemented: false,
    navItems: [{ label: 'Présentation', path: '' }],
    routes: [
      {
        index: true,
        element: (
          <ModulePlaceholderPage
            title={config.label}
            description={config.description}
            plannedFeatures={plannedFeatures}
          />
        ),
      },
    ],
  }
}
