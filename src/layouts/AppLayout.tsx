import { Suspense, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Loader } from '@/components/feedback/Loader'
import { useAuth } from '@/core/auth/AuthContext'
import { useModules } from '@/core/modules/ModulesContext'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import styles from './layouts.module.css'

export function AppLayout() {
  const { user } = useAuth()
  const { loading } = useModules()
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()

  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (loading) return <Loader />

  return (
    <div className={styles.shell}>
      <Sidebar open={menuOpen} onNavigate={() => setMenuOpen(false)} />
      <div className={styles.main}>
        <Topbar onMenuClick={() => setMenuOpen(true)} />
        <main className={styles.content}>
          <Suspense fallback={<Loader />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
