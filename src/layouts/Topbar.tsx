import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Bell, BellOff, ChevronDown, ChevronRight, KeyRound, LogOut, Moon, Search, Sun } from 'lucide-react'
import { ChangePasswordModal } from '@/components/layout/ChangePasswordModal'
import { useAuth } from '@/core/auth/AuthContext'
import { MODULES } from '@/core/modules/registry'
import { modulePath, useVisibleModules } from '@/core/modules/useVisibleModules'
import { notificationService } from '@/core/notifications/notificationService'
import { useTheme } from '@/app/ThemeProvider'
import { initials } from '@/lib/format'
import { useClickAway } from '@/lib/hooks'
import styles from './layouts.module.css'

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

/** Fil d'Ariane déduit de l'adresse : Service › Page. */
function Breadcrumb() {
  const { pathname } = useLocation()
  const crumbs = useMemo(() => {
    const module = [...MODULES].sort((a, b) => b.basePath.length - a.basePath.length).find((m) => (m.basePath === '/' ? pathname === '/' : pathname === m.basePath || pathname.startsWith(`${m.basePath}/`)))
    if (!module) return []
    const rest = pathname.slice(module.basePath === '/' ? 1 : module.basePath.length + 1)
    const item = module.navItems.find((n) => n.path === rest)
    const list: { label: string; to?: string }[] = [{ label: module.label, to: rest ? module.basePath : undefined }]
    if (rest) list.push({ label: item?.label ?? 'Détail' })
    else if (module.navItems.length > 1) list[0] = { label: module.label }
    return list
  }, [pathname])
  if (crumbs.length === 0) return null
  return (
    <nav aria-label="Fil d’Ariane" className={styles.breadcrumb}>
      {crumbs.map((c, i) => (
        <Fragment key={c.label}>
          {i > 0 && <ChevronRight size={14} className={styles.crumbSep} />}
          {c.to ? <Link to={c.to} className={styles.crumbLink}>{c.label}</Link> : <span className={styles.crumbCurrent} aria-current="page">{c.label}</span>}
        </Fragment>
      ))}
    </nav>
  )
}

/** Recherche dans les pages auxquelles l'utilisateur a accès. Raccourci : Ctrl/⌘ + K. */
function GlobalSearch() {
  const [query, setQuery] = useState('')
  const [focused, setFocused] = useState(false)
  const [active, setActive] = useState(0)
  const navigate = useNavigate()
  const { visible } = useVisibleModules()
  const input = useRef<HTMLInputElement>(null)
  const box = useRef<HTMLDivElement>(null)
  useClickAway(box, () => setFocused(false), focused)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); input.current?.focus() } }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return visible
      .flatMap((m) => m.navItems.map((item) => ({ module: m, item, label: item.label === 'Présentation' ? m.label : `${m.label} › ${item.label}` })))
      .filter((r) => r.label.toLowerCase().includes(q)).slice(0, 7)
  }, [query, visible])

  const go = (r: (typeof results)[number]) => { navigate(modulePath(r.module, r.item.path)); setQuery(''); setFocused(false); input.current?.blur() }
  return (
    <div ref={box} className={styles.searchBox}>
      <Search size={16} className={styles.searchIcon} />
      <input
        ref={input} className={styles.searchInput} type="search" placeholder="Rechercher une page…" aria-label="Rechercher une page"
        value={query} onFocus={() => setFocused(true)}
        onChange={(e) => { setQuery(e.target.value); setActive(0) }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)) }
          if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
          if (e.key === 'Enter' && results[active]) go(results[active])
        }}
      />
      {!query && !focused && <kbd className={styles.kbd}>{isMac ? '⌘' : 'Ctrl'} K</kbd>}
      {focused && query.trim() && (
        <div className={styles.results} role="listbox">
          {results.length === 0 && <div className={styles.resultEmpty}>Aucune page trouvée</div>}
          {results.map((r, i) => (
            <button key={r.label} role="option" aria-selected={i === active} className={`${styles.result} ${i === active ? styles.resultActive : ''}`} onMouseEnter={() => setActive(i)} onClick={() => go(r)}>
              <r.module.icon size={16} /> {r.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function Notifications() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const ref = useRef<HTMLDivElement>(null)
  useClickAway(ref, () => setOpen(false), open)
  const { data = [] } = useQuery({ queryKey: ['notifications'], queryFn: notificationService.list, refetchInterval: 30_000 })
  const count = data.length
  return (
    <div ref={ref} className={styles.dropdownWrap}>
      <button type="button" className={styles.iconBtn} aria-label={`Notifications${count ? ` (${count})` : ''}`} aria-haspopup="true" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Bell size={18} />
        {count > 0 && <span className={styles.countBadge}>{count > 9 ? '9+' : count}</span>}
      </button>
      {open && (
        <div className={styles.dropdown} style={{ width: 340 }}>
          <div className={styles.dropdownTitle}>Notifications {count > 0 && <span className={styles.muted}>· {count}</span>}</div>
          {count === 0 && <div className={styles.emptyNotif}><BellOff size={22} /> Tout est à jour</div>}
          {data.map((n) => (
            <button key={n.id} className={styles.notif} onClick={() => { setOpen(false); if (n.to) navigate(n.to) }}>
              <span className={styles.notifTitle}>{n.title}</span>
              <span className={styles.notifMsg}>{n.message}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function ProfileMenu() {
  const [open, setOpen] = useState(false)
  const [changing, setChanging] = useState(false)
  const { user, role, logout } = useAuth()
  const ref = useRef<HTMLDivElement>(null)
  useClickAway(ref, () => setOpen(false), open)
  if (!user || !role) return null
  return (
    <div ref={ref} className={styles.dropdownWrap}>
      <button type="button" className={styles.profileBtn} aria-haspopup="true" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className={styles.avatar}>{initials(user.fullName)}</span>
        <span className={styles.profileText}>
          <span className={styles.profileName}>{user.fullName}</span>
          <span className={styles.profileRole}>{role.label}</span>
        </span>
        <ChevronDown size={15} className={styles.profileChevron} />
      </button>
      {open && (
        <div className={styles.dropdown} style={{ width: 270 }}>
          <div className={styles.profileHead}>
            <span className={`${styles.avatar} ${styles.avatarLg}`}>{initials(user.fullName)}</span>
            <div style={{ minWidth: 0 }}><div className={styles.profileName}>{user.fullName}</div><div className={styles.profileRole}>{user.email}</div><span className={styles.rolePill}>{role.label}</span></div>
          </div>
          <button className={styles.menuItem} onClick={() => { setOpen(false); setChanging(true) }}><KeyRound size={16} /> Changer mon mot de passe</button>
          <button className={`${styles.menuItem} ${styles.menuDanger}`} onClick={logout}><LogOut size={16} /> Se déconnecter</button>
        </div>
      )}
      <ChangePasswordModal open={changing} onClose={() => setChanging(false)} />
    </div>
  )
}

export function Topbar() {
  const { theme, toggleTheme } = useTheme()
  return (
    <header className={styles.topbar}>
      <Breadcrumb />
      <span className={styles.spacer} />
      <GlobalSearch />
      <div className={styles.actions}>
        <button type="button" className={styles.iconBtn} onClick={toggleTheme} aria-label={theme === 'light' ? 'Activer le thème sombre' : 'Activer le thème clair'} title={theme === 'light' ? 'Thème sombre' : 'Thème clair'}>
          {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        </button>
        <Notifications />
        <span className={styles.divider} />
        <ProfileMenu />
      </div>
    </header>
  )
}
