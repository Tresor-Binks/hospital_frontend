import { Suspense, useCallback, useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Loader } from '@/components/feedback/Loader'
import { readLocal, writeLocal } from '@/core/api/client'
import { useAuth } from '@/core/auth/AuthContext'
import { useModules } from '@/core/modules/ModulesContext'
import { useMediaQuery } from '@/lib/hooks'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import styles from './layouts.module.css'

const COLLAPSED_KEY = 'hospital.sidebarCollapsed'

export function AppLayout() {
  const { user } = useAuth()
  const { loading } = useModules()
  const location = useLocation()
  const narrow = useMediaQuery('(max-width: 959px)')
  const [collapsed, setCollapsed] = useState(() => readLocal<boolean>(COLLAPSED_KEY, false))
  const [overlayOpen, setOverlayOpen] = useState(false)

  // Grand écran : la préférence (réduit / ouvert) est mémorisée. Petit écran : le menu est un panneau superposé.
  const toggle = useCallback(() => {
    if (narrow) setOverlayOpen((o) => !o)
    else setCollapsed((c) => { writeLocal(COLLAPSED_KEY, !c); return !c })
  }, [narrow])
  const closeOverlay = useCallback(() => setOverlayOpen(false), [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') { e.preventDefault(); toggle() }
      if (e.key === 'Escape') setOverlayOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [toggle])
  useEffect(() => { if (!narrow) setOverlayOpen(false) }, [narrow])

  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (loading) return <Loader />

  const isCollapsed = narrow ? !overlayOpen : collapsed
  return (
    <div className={styles.shell}>
      <Sidebar collapsed={isCollapsed} overlay={narrow && overlayOpen} onToggle={toggle} onNavigate={closeOverlay} />
      <div className={styles.main}>
        <Topbar />
        <main className={styles.content}>
          <Suspense fallback={<Loader />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
