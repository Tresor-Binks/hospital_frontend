import { useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { FormField, formStyles } from '@/components/forms/FormField'
import { useAction } from '@/core/api/useAction'
import { useAuth } from '@/core/auth/AuthContext'
import { authService } from '@/core/auth/authService'
import { PASSWORD_RULES } from '@/core/auth/passwordPolicy'

export function ChangePasswordModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user } = useAuth()
  const [v, setV] = useState({ current: '', password: '', confirm: '' })
  const close = () => { setV({ current: '', password: '', confirm: '' }); onClose() }
  const change = useAction(authService.changePassword, { success: 'Mot de passe modifié', onSuccess: close })
  return (
    <Modal open={open} title="Changer mon mot de passe" onClose={close}
      footer={<><Button variant="secondary" onClick={close}>Annuler</Button><Button disabled={change.isPending} onClick={() => user && change.mutate({ userId: user.id, ...v })}>Enregistrer</Button></>}>
      <div className={formStyles.form}>
        <FormField label="Mot de passe actuel"><input type="password" autoComplete="current-password" className={formStyles.control} value={v.current} onChange={(e) => setV({ ...v, current: e.target.value })} /></FormField>
        <FormField label="Nouveau mot de passe"><input type="password" autoComplete="new-password" className={formStyles.control} value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} /></FormField>
        <FormField label="Confirmer le nouveau mot de passe"><input type="password" autoComplete="new-password" className={formStyles.control} value={v.confirm} onChange={(e) => setV({ ...v, confirm: e.target.value })} /></FormField>
        <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, color: 'var(--text-muted)' }}>{PASSWORD_RULES.map((r) => <li key={r.id} style={{ color: r.test(v.password) ? 'var(--success)' : undefined }}>{r.label}</li>)}</ul>
      </div>
    </Modal>
  )
}
