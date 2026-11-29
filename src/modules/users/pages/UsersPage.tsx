import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { UserPlus } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataTable, type Column, type TableFilter } from '@/components/data/DataTable'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { RequirePermission } from '@/core/auth/RequirePermission'
import { useAuth } from '@/core/auth/AuthContext'
import { useAction } from '@/core/api/useAction'
import { ROLES } from '@/core/auth/roles'
import type { RoleId } from '@/core/types'
import { useNewParam } from '@/lib/useNewParam'
import { UserForm } from '../components/UserForm'
import { userService, type UserRow } from '../services/userService'

const filters: TableFilter<UserRow>[] = [
  { key: 'role', label: 'Profil', options: ROLES.map((r) => ({ value: r.id, label: r.label })), matches: (u, v) => u.roleId === v },
  { key: 'status', label: 'Statut', options: [{ value: 'active', label: 'Actifs' }, { value: 'inactive', label: 'Désactivés' }], matches: (u, v) => (v === 'active') === u.active },
]

export default function UsersPage() {
  const { user: me, can } = useAuth()
  const canManage = can('users:manage')
  const [creating, setCreating] = useNewParam()
  const query = useQuery({ queryKey: ['users'], queryFn: userService.listUsers })
  const [codeInfo, setCodeInfo] = useState<{ fullName: string; tempCode: string } | null>(null)
  const create = useAction(userService.create, { success: (r) => `Compte de ${r.user.fullName} créé`, onSuccess: (r) => { setCreating(false); setCodeInfo({ fullName: r.user.fullName, tempCode: r.tempCode }) } })
  const reset = useAction(userService.resetPassword, { onSuccess: (r) => setCodeInfo(r) })
  const setActive = useAction(userService.setActive, { success: 'Statut du compte mis à jour' })
  const changeRole = useAction(userService.changeRole, { success: 'Profil modifié' })

  const columns: Column<UserRow>[] = [
    { key: 'fullName', header: 'Nom', sortValue: (u) => u.fullName, render: (u) => <strong>{u.fullName}{u.id === me?.id && ' (vous)'}</strong> },
    { key: 'email', header: 'Courriel' },
    {
      key: 'role', header: 'Profil',
      render: (u) => canManage && u.id !== me?.id ? (
        <select aria-label={`Profil de ${u.fullName}`} value={u.roleId} onChange={(e) => changeRole.mutate({ id: u.id, roleId: e.target.value as RoleId })} style={{ height: 32, border: '1px solid var(--border)', borderRadius: 6, background: 'var(--surface)', padding: '0 8px' }}>
          {ROLES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
        </select>
      ) : ROLES.find((r) => r.id === u.roleId)?.label,
    },
    { key: 'active', header: 'Statut', render: (u) => <><Badge tone={u.active ? 'success' : 'neutral'}>{u.active ? 'Actif' : 'Désactivé'}</Badge> {u.pendingFirstLogin && <Badge tone="warning">Première connexion en attente</Badge>}</> },
    {
      key: 'actions', header: '', align: 'right',
      render: (u) => u.id !== me?.id && (
        <RequirePermission permission="users:manage">
          <span style={{ display: 'inline-flex', gap: 6 }}>
            <Button variant="secondary" onClick={() => reset.mutate(u.id)}>Réinitialiser le mot de passe</Button>
            <Button variant="secondary" onClick={() => setActive.mutate({ id: u.id, active: !u.active })}>{u.active ? 'Désactiver' : 'Réactiver'}</Button>
          </span>
        </RequirePermission>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Utilisateurs" description="Comptes de l’établissement et profils d’accès."
        actions={<RequirePermission permission="users:manage"><Button icon={<UserPlus size={16} />} onClick={() => setCreating(true)}>Nouvel utilisateur</Button></RequirePermission>}
      />
      <DataTable
        data={query.data} columns={columns} rowKey={(u) => u.id}
        loading={query.isLoading} error={query.error} onRetry={() => query.refetch()}
        searchText={(u) => `${u.fullName} ${u.email}`} searchPlaceholder="Nom, courriel…" filters={filters}
      />
      <Modal open={!!codeInfo} title="Code temporaire" onClose={() => setCodeInfo(null)} footer={<Button onClick={() => setCodeInfo(null)}>J’ai noté le code</Button>}>
        <p>Transmettez ce code à <strong>{codeInfo?.fullName}</strong>. À sa première connexion, il devra définir son propre mot de passe.</p>
        <p style={{ fontSize: 28, fontWeight: 700, letterSpacing: 4, textAlign: 'center', margin: '16px 0' }} aria-label="Code temporaire">{codeInfo?.tempCode}</p>
        <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Ce code n’est affiché qu’une seule fois.</p>
      </Modal>
      <Modal open={creating} title="Nouvel utilisateur" onClose={() => setCreating(false)}>
        <UserForm busy={create.isPending} onCancel={() => setCreating(false)} onSubmit={(v) => create.mutate(v)} />
      </Modal>
    </>
  )
}
