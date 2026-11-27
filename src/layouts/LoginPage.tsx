import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AlertCircle, ArrowLeft, ChevronRight, Eye, EyeOff, HeartPulse, Lock, Moon, Search, ShieldCheck, Sun, Users, Workflow } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/core/auth/AuthContext'
import { getRole } from '@/core/auth/roles'
import { loadUsers } from '@/core/auth/userStore'
import { fr } from '@/core/i18n/fr'
import type { RoleId, User } from '@/core/types'
import { useTheme } from '@/app/ThemeProvider'
import { initials } from '@/lib/format'
import styles from './login.module.css'

const ROLE_COLORS: Record<RoleId, string> = {
  director: '#7c3aed', admin: '#0e7490', receptionist: '#db2777', doctor: '#2563eb', nurse: '#059669',
  labTechnician: '#d97706', pharmacist: '#0d9488', cashier: '#ea580c', accountant: '#4f46e5', auditor: '#64748b',
}
const accent = (user: User) => ({ '--accent': ROLE_COLORS[user.roleId] }) as React.CSSProperties

const HIGHLIGHTS = [
  { icon: Users, title: 'Un dossier patient unique', text: 'Accueil, soins, caisse et pharmacie travaillent sur la même information.' },
  { icon: Workflow, title: 'Un parcours de soins connecté', text: 'Du premier accueil jusqu’à la délivrance des médicaments.' },
  { icon: ShieldCheck, title: 'Des accès adaptés à chaque métier', text: 'Chacun voit uniquement ce qui concerne son rôle.' },
]

function Brand() {
  return (
    <div className={styles.logo}>
      <span className={styles.logoIcon}><HeartPulse size={22} /></span>
      {fr.appName}
    </div>
  )
}

function ProfileStep({ onSelect }: { onSelect: (user: User) => void }) {
  const [query, setQuery] = useState('')
  const users = useMemo(() => loadUsers(), [])
  const filtered = users.filter((u) => `${u.fullName} ${getRole(u.roleId).label}`.toLowerCase().includes(query.trim().toLowerCase()))
  return (
    <div className={styles.panel}>
      <h1 className={styles.title}>Bienvenue</h1>
      <p className={styles.subtitle}>Sélectionnez votre profil pour accéder à votre espace de travail.</p>
      <div className={styles.search}>
        <Search size={16} />
        <input className={styles.searchInput} type="search" placeholder="Rechercher un nom ou une fonction…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Rechercher un profil" />
      </div>
      <div className={styles.list}>
        {filtered.map((u) => (
          <button key={u.id} className={styles.profile} style={accent(u)} disabled={!u.active} onClick={() => onSelect(u)}>
            <span className={styles.avatar}>{initials(u.fullName)}</span>
            <span className={styles.grow}>
              <div className={styles.profileName}>{u.fullName}</div>
              <div className={styles.profileRole}>{getRole(u.roleId).label}</div>
            </span>
            {u.active ? <ChevronRight size={18} className={styles.chevron} /> : <Badge tone="neutral">Désactivé</Badge>}
          </button>
        ))}
        {filtered.length === 0 && <div className={styles.empty}>Aucun profil ne correspond à votre recherche.</div>}
      </div>
    </div>
  )
}

function PasswordStep({ user, onBack, onSuccess }: { user: User; onBack: () => void; onSuccess: () => void }) {
  const { login } = useAuth()
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [shakeKey, setShakeKey] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => input.current?.focus(), [])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!password) { setError('Saisissez votre code d’accès.'); setShakeKey((k) => k + 1); return }
    setBusy(true)
    setError('')
    try {
      await login(user.id, password)
      onSuccess()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connexion impossible.')
      setShakeKey((k) => k + 1)
      setPassword('')
      input.current?.focus()
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className={styles.panel} onSubmit={submit} style={accent(user)} noValidate>
      <button type="button" className={styles.back} onClick={onBack}><ArrowLeft size={16} /> Changer de profil</button>
      <div className={styles.identity}>
        <div className={`${styles.avatar} ${styles.avatarLarge}`}>{initials(user.fullName)}</div>
        <div className={styles.profileName}>{user.fullName}</div>
        <span className={styles.rolePill}>{getRole(user.roleId).label}</span>
      </div>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="access-code">Code d’accès</label>
        <div key={shakeKey} className={`${styles.inputWrap} ${error ? styles.shake : ''}`}>
          <Lock size={17} />
          <input
            ref={input} id="access-code" className={`${styles.input} ${error ? styles.inputError : ''}`}
            type={visible ? 'text' : 'password'} autoComplete="current-password" placeholder="Saisissez votre code"
            value={password} onChange={(e) => { setPassword(e.target.value); setError('') }} aria-invalid={!!error}
          />
          <button type="button" className={styles.eye} onClick={() => setVisible((v) => !v)} aria-label={visible ? 'Masquer le code' : 'Afficher le code'}>
            {visible ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        {error && <div className={styles.error} role="alert"><AlertCircle size={15} /> {error}</div>}
      </div>
      <button type="submit" className={styles.submit} disabled={busy}>
        {busy ? <><span className={styles.spinner} /> Connexion…</> : 'Se connecter'}
      </button>
    </form>
  )
}

export default function LoginPage() {
  const { user } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const location = useLocation()
  const [selected, setSelected] = useState<User | null>(null)
  const from = (location.state as { from?: string } | null)?.from ?? '/'

  if (user) return <Navigate to={from} replace />

  return (
    <div className={styles.page}>
      <aside className={styles.brand}>
        <div className={styles.brandTop}><Brand /></div>
        <div className={styles.brandBody}>
          <h2 className={styles.headline}>Tous les services de l’établissement, au même endroit.</h2>
          <p className={styles.lead}>Une application pensée pour les cliniques, cabinets médicaux et hôpitaux.</p>
          <div className={styles.points}>
            {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
              <div key={title} className={styles.point}>
                <span className={styles.pointIcon}><Icon size={18} /></span>
                <div><div className={styles.pointTitle}>{title}</div><div className={styles.pointText}>{text}</div></div>
              </div>
            ))}
          </div>
        </div>
        <div className={styles.brandFoot}>© {new Date().getFullYear()} {fr.appName}</div>
      </aside>

      <main className={styles.side}>
        <Button className={styles.themeBtn} variant="ghost" iconOnly aria-label="Changer de thème" onClick={toggleTheme} icon={theme === 'light' ? <Moon size={18} /> : <Sun size={18} />} />
        <div style={{ width: '100%', maxWidth: 440 }}>
          <div className={styles.mobileBrand}><span className={styles.logoIcon}><HeartPulse size={20} /></span>{fr.appName}</div>
          {selected
            ? <PasswordStep key={selected.id} user={selected} onBack={() => setSelected(null)} onSuccess={() => navigate(from, { replace: true })} />
            : <ProfileStep onSelect={setSelected} />}
        </div>
      </main>
    </div>
  )
}
