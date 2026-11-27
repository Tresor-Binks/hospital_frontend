import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Bell, LogOut, Menu, Moon, Search, Sun } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/core/auth/AuthContext'
import { modulePath, useVisibleModules } from '@/core/modules/useVisibleModules'
import { notificationService } from '@/core/notifications/notificationService'
import { useTheme } from '@/app/ThemeProvider'
import { formatDateTime, initials } from '@/lib/format'
import styles from './layouts.module.css'

/** Recherche dans les pages auxquelles l'utilisateur a accès (menus et sous-pages). */
function GlobalSearch() {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const { visible } = useVisibleModules()

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return visible
      .flatMap((m) => m.navItems.map((item) => ({ module: m, item, label: item.label === 'Présentation' ? m.label : `${m.label} › ${item.label}` })))
      .filter((r) => r.label.toLowerCase().includes(q))
      .slice(0, 6)
  }, [query, visible])

  return (
    <div className={styles.searchBox}>
      <Search size={16} />
      <input
        className={styles.searchInput}
        type="search"
        placeholder="Rechercher une page…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {query.trim() && (
        <div className={styles.results}>
          {results.length === 0 && <div className={styles.result}><span className={styles.resultHint}>Aucune page trouvée</span></div>}
          {results.map((r) => (
            <button
              key={r.label}
              className={styles.result}
              onClick={() => { navigate(modulePath(r.module, r.item.path)); setQuery('') }}
            >
              {r.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function Notifications() {
  const [open, setOpen] = useState(false)
  const { data = [] } = useQuery({ queryKey: ['notifications'], queryFn: notificationService.list })
  const unread = data.filter((n) => !n.read).length
  return (
    <div className={styles.dropdownWrap}>
      <Button variant="ghost" iconOnly aria-label="Notifications" onClick={() => setOpen((o) => !o)} icon={<Bell size={18} />} />
      {unread > 0 && <span className={styles.dot} />}
      {open && (
        <div className={styles.dropdown}>
          <div className={styles.dropdownTitle}>Notifications</div>
          {data.map((n) => (
            <div key={n.id} className={`${styles.notif} ${n.read ? '' : styles.notifUnread}`}>
              <div className={styles.notifTitle}>{n.title}</div>
              <div className={styles.notifMsg}>{n.message}</div>
              <div className={styles.resultHint}>{formatDateTime(n.createdAt)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function ProfileMenu() {
  const [open, setOpen] = useState(false)
  const { user, role, logout } = useAuth()
  if (!user || !role) return null
  return (
    <div className={styles.dropdownWrap}>
      <button className={styles.profileBtn} onClick={() => setOpen((o) => !o)}>
        <span className={styles.avatar}>{initials(user.fullName)}</span>
        <span className={styles.profileText}>
          <div className={styles.profileName}>{user.fullName}</div>
          <div className={styles.profileRole}>{role.label}</div>
        </span>
      </button>
      {open && (
        <div className={styles.dropdown} style={{ width: 220 }}>
          <button className={styles.menuItem} onClick={logout}><LogOut size={16} /> Changer de profil</button>
        </div>
      )}
    </div>
  )
}

export function Topbar({ onMenuClick }: { onMenuClick: () => void }) {
  const { theme, toggleTheme } = useTheme()
  return (
    <header className={styles.topbar}>
      <Button className={styles.menuBtn} variant="ghost" iconOnly aria-label="Ouvrir le menu" onClick={onMenuClick} icon={<Menu size={20} />} />
      <GlobalSearch />
      <span className={styles.spacer} />
      <Button
        variant="ghost" iconOnly
        aria-label={theme === 'light' ? 'Activer le thème sombre' : 'Activer le thème clair'}
        onClick={toggleTheme}
        icon={theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
      />
      <Notifications />
      <ProfileMenu />
    </header>
  )
}
