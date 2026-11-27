import { lazy, type ComponentType } from 'react'

/** Charge une page à la demande : `lazyPage(() => import('./pages/X'))`. */
export function lazyPage(loader: () => Promise<{ default: ComponentType }>) {
  const Page = lazy(loader)
  return <Page />
}
