import { createHashRouter, type RouteObject } from 'react-router-dom'
import { AppLayout } from '@/layouts/AppLayout'
import { AuthLayout } from '@/layouts/AuthLayout'
import { NotFoundPage } from '@/components/layout/StatusPages'
import { lazyPage } from '@/core/modules/lazyPage'
import { ModuleGuard } from '@/core/modules/ModuleGuard'
import { MODULES } from '@/core/modules/registry'

// Un routeur « hash » fonctionne à l'identique dans Tauri et sur un hébergement web statique.
// Chaque module génère sa route racine protégée par ModuleGuard (activation + permission).
const moduleRoutes: RouteObject[] = MODULES.map((module) => ({
  // Le tableau de bord occupe la racine '/', les autres modules leur propre préfixe.
  path: module.basePath,
  element: <ModuleGuard module={module} />,
  children: module.routes,
}))

export const router = createHashRouter([
  { element: <AuthLayout />, children: [{ path: '/login', element: lazyPage(() => import('@/layouts/LoginPage')) }] },
  {
    element: <AppLayout />,
    children: [...moduleRoutes, { path: '*', element: <NotFoundPage /> }],
  },
])
