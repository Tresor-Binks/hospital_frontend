import { useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Logo } from '@/components/layout/Logo'
import { fr } from '@/core/i18n/fr'
import type { ModuleManifest } from '@/core/modules/types'
import { modulePath, useVisibleModules } from '@/core/modules/useVisibleModules'
import styles from './layouts.module.css'

interface SidebarProps { collapsed: boolean; overlay: boolean; onToggle: () => void; onNavigate: () => void }

const isActive = (m: ModuleManifest, pathname: string) => (m.basePath === '/' ? pathname === '/' : pathname === m.basePath || pathname.startsWith(`${m.basePath}/`))

export function Sidebar({ collapsed, overlay, onToggle, onNavigate }: SidebarProps) {
  const { groups } = useVisibleModules()
  const { pathname } = useLocation()
  // En mode réduit, un survol affiche le nom du service et ses sous-pages.
  const [flyout, setFlyout] = useState<{ module: ModuleManifest; top: number } | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const keepFlyout = () => window.clearTimeout(timer.current)
  const closeFlyoutSoon = () => { keepFlyout(); timer.current = window.setTimeout(() => setFlyout(null), 140) }
  const showFlyout = (module: ModuleManifest, el: HTMLElement) => {
    if (!collapsed) return
    keepFlyout()
    setFlyout({ module, top: el.getBoundingClientRect().top })
  }

  return (
    <>
      {overlay && <div className={styles.backdrop} onClick={onNavigate} aria-hidden />}
      <div className={`${styles.slot} ${collapsed ? styles.slotCollapsed : ''}`}>
        <aside className={`${styles.sidebar} ${collapsed ? styles.collapsed : ''} ${overlay ? styles.overlay : ''}`}>
          <div className={styles.brand}>
            <Logo size={38} />
            <div className={styles.brandText}>
              <div className={styles.brandName}>{fr.appName}</div>
              <div className={styles.brandSub}>{fr.appFullName}</div>
            </div>
          </div>
          <button
            type="button" className={styles.edgeToggle} onClick={onToggle}
            aria-label={collapsed ? 'Ouvrir le menu' : 'Réduire le menu'} aria-expanded={!collapsed} title={`${collapsed ? 'Ouvrir' : 'Réduire'} le menu (Ctrl+B)`}
          >
            {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
          </button>

          <nav className={styles.nav} aria-label="Navigation principale" onScroll={() => setFlyout(null)}>
            {groups.map(({ group, modules }) => (
              <div key={group}>
                {group !== 'Général' && <div className={styles.groupTitle}><span>{group}</span></div>}
                {modules.map((m) => {
                  const Icon = m.icon
                  const active = isActive(m, pathname)
                  return (
                    <div key={m.id}>
                      <NavLink
                        to={m.basePath} end={m.basePath === '/'} onClick={onNavigate}
                        className={`${styles.link} ${active ? styles.linkActive : ''}`}
                        onMouseEnter={(e) => showFlyout(m, e.currentTarget)} onMouseLeave={closeFlyoutSoon}
                        onFocus={(e) => showFlyout(m, e.currentTarget)} onBlur={closeFlyoutSoon}
                      >
                        <Icon size={19} className={styles.linkIcon} />
                        <span className={styles.linkLabel}>{m.label}</span>
                        {!m.implemented && <span className={styles.soon}>Bientôt</span>}
                      </NavLink>
                      {active && !collapsed && m.navItems.length > 1 && m.navItems.map((item) => (
                        <NavLink
                          key={item.path} to={modulePath(m, item.path)} end onClick={onNavigate}
                          className={({ isActive: on }) => `${styles.subLink} ${on ? styles.subLinkActive : ''}`}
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
      </div>

      {collapsed && flyout && (
        <div className={styles.flyout} style={{ top: flyout.top }} onMouseEnter={keepFlyout} onMouseLeave={closeFlyoutSoon}>
          <div className={styles.flyoutTitle}>{flyout.module.label}</div>
          {flyout.module.navItems.length > 1 && flyout.module.navItems.map((item) => (
            <NavLink key={item.path} to={modulePath(flyout.module, item.path)} end onClick={() => { setFlyout(null); onNavigate() }} className={({ isActive: on }) => `${styles.flyoutLink} ${on ? styles.flyoutLinkActive : ''}`}>
              {item.label}
            </NavLink>
          ))}
        </div>
      )}
    </>
  )
}
