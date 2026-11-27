import { useQuery } from '@tanstack/react-query'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Loader } from '@/components/feedback/Loader'
import { ErrorState } from '@/components/feedback/ErrorState'
import { MODULES } from '@/core/modules/registry'
import type { PermissionCode } from '@/core/types'
import { userService } from '../services/userService'

const moduleLabel = (code: PermissionCode) => MODULES.find((m) => code.startsWith(`${m.id}:`))?.label ?? code

export default function RolesPage() {
  const query = useQuery({ queryKey: ['roles'], queryFn: userService.listRoles })
  return (
    <>
      <PageHeader title="Profils et permissions" description="Matrice simulée : elle ne protège que l’affichage. Django appliquera les mêmes règles côté serveur." />
      {query.isLoading && <Loader />}
      {query.error && <ErrorState onRetry={() => query.refetch()} />}
      <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))' }}>
        {query.data?.map((role) => {
          const manageable = role.permissions.filter((p) => p.endsWith(':manage'))
          const viewOnly = role.permissions.filter((p) => p.endsWith(':view') && !manageable.includes(p.replace(':view', ':manage') as PermissionCode))
          return (
            <Card key={role.id} title={role.label}>
              <p style={{ color: 'var(--text-muted)', marginBottom: 12 }}>{role.description}</p>
              {manageable.length > 0 && (
                <div style={{ marginBottom: 10 }}>
                  <div style={{ fontWeight: 600, marginBottom: 6 }}>Gestion</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{manageable.map((p) => <Badge key={p} tone="success">{moduleLabel(p)}</Badge>)}</div>
                </div>
              )}
              {viewOnly.length > 0 && (
                <div>
                  <div style={{ fontWeight: 600, marginBottom: 6 }}>Lecture seule</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{viewOnly.map((p) => <Badge key={p}>{moduleLabel(p)}</Badge>)}</div>
                </div>
              )}
            </Card>
          )
        })}
      </div>
    </>
  )
}
