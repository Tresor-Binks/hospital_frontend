import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { FormField, formStyles } from '@/components/forms/FormField'
import { ROLES } from '@/core/auth/roles'
import type { RoleId } from '@/core/types'
import type { NewUserInput } from '../services/userService'

export function UserForm({ onSubmit, onCancel, busy }: { onSubmit: (v: NewUserInput) => void; onCancel: () => void; busy?: boolean }) {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [roleId, setRoleId] = useState<RoleId>('receptionist')
  const [submitted, setSubmitted] = useState(false)
  const nameOk = fullName.trim().length >= 3
  const emailOk = /^\S+@\S+\.\S+$/.test(email.trim())
  return (
    <form className={formStyles.form} noValidate onSubmit={(e) => { e.preventDefault(); setSubmitted(true); if (nameOk && emailOk) onSubmit({ fullName, email, roleId }) }}>
      <FormField label="Nom complet" error={submitted && !nameOk ? 'Nom invalide' : undefined}><input className={formStyles.control} value={fullName} onChange={(e) => setFullName(e.target.value)} /></FormField>
      <FormField label="Courriel" error={submitted && !emailOk ? 'Courriel invalide' : undefined}><input type="email" className={formStyles.control} value={email} onChange={(e) => setEmail(e.target.value)} /></FormField>
      <FormField label="Profil">
        <select className={formStyles.control} value={roleId} onChange={(e) => setRoleId(e.target.value as RoleId)}>{ROLES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</select>
      </FormField>
      <p className={formStyles.hint}>Le compte accède uniquement aux modules autorisés par son profil.</p>
      <div className={formStyles.footer}><Button variant="secondary" onClick={onCancel}>Annuler</Button><Button type="submit" disabled={busy}>Créer le compte</Button></div>
    </form>
  )
}
