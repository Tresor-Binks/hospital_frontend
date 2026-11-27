import { NavLink, useLocation } from 'react-router-dom'
import { HeartPulse } from 'lucide-react'
import { fr } from '@/core/i18n/fr'
import { modulePath, useVisibleModules } from '@/core/modules/useVisibleModules'
import styles from './layouts.module.css'

export function Sidebar({ open, onNavigate }: { open: boolean; onNavigate: () => void }) {
  const { groups } = useVisibleModules()
  const { pathname } = useLocation()

  return (
    <>
      {open && <div className={styles.backdrop} onClick={onNavigate} />}
      <aside className={`${styles.sidebar} ${open ? styles.sidebarOpen : ''}`}>
        <div className={styles.brand}>
          <span className={styles.brandIcon}><HeartPulse size={18} /></span>
          {fr.appName}
        </div>
        <nav className={styles.nav} aria-label="Navigation principale">
          {groups.map(({ group, modules }) => (
            <div key={group}>
              {group !== 'Général' && <div className={styles.groupTitle}>{group}</div>}
              {modules.map((m) => {
                const Icon = m.icon
                const active = m.basePath === '/' ? pathname === '/' : pathname === m.basePath || pathname.startsWith(`${m.basePath}/`)
                return (
                  <div key={m.id}>
                    <NavLink
                      to={m.basePath}
                      end={m.basePath === '/'}
                      onClick={onNavigate}
                      className={`${styles.link} ${active ? styles.linkActive : ''}`}
                    >
                      <Icon size={18} />
                      <span className={styles.linkLabel}>{m.label}</span>
                      {!m.implemented && <span className={styles.soon}>Bientôt</span>}
                    </NavLink>
                    {active && m.navItems.length > 1 && m.navItems.map((item) => (
                      <NavLink
                        key={item.path}
                        to={modulePath(m, item.path)}
                        end
                        onClick={onNavigate}
                        className={({ isActive }) => `${styles.subLink} ${isActive ? styles.subLinkActive : ''}`}
                      >
                        {item.label}
                      </NavLink>
                    ))}
                  </div>
                )
              })}
            </div>
          ))}
        </nav>
      </aside>
    </>
  )
}
