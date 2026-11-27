import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataTable, type Column, type TableFilter } from '@/components/data/DataTable'
import { StatusBadge, type StatusMap } from '@/components/ui/StatusBadge'
import { Button } from '@/components/ui/Button'
import { formStyles } from '@/components/forms/FormField'
import { downloadCsv } from '@/lib/download'
import type { AuditLogEntry } from '@/core/types'
import { MODULES } from '@/core/modules/registry'
import { formatDateTime } from '@/lib/format'
import { auditService } from '../services/auditService'

const ACTIONS: StatusMap<AuditLogEntry['action']> = {
  login: { label: 'Connexion', tone: 'neutral' },
  view: { label: 'Consultation', tone: 'info' },
  create: { label: 'Création', tone: 'success' },
  update: { label: 'Modification', tone: 'warning' },
  delete: { label: 'Suppression', tone: 'danger' },
  export: { label: 'Export', tone: 'info' },
}
const moduleLabel = (id: string) => MODULES.find((m) => m.id === id)?.label ?? id

const columns: Column<AuditLogEntry>[] = [
  { key: 'timestamp', header: 'Date et heure', sortValue: (a) => a.timestamp, render: (a) => formatDateTime(a.timestamp) },
  { key: 'userName', header: 'Utilisateur', render: (a) => <><strong>{a.userName}</strong><div style={{ color: 'var(--text-muted)', fontSize: 12 }}>{a.roleLabel}</div></> },
  { key: 'action', header: 'Action', render: (a) => <StatusBadge status={a.action} map={ACTIONS} /> },
  { key: 'moduleId', header: 'Module', render: (a) => moduleLabel(a.moduleId) },
  { key: 'target', header: 'Élément concerné' },
]

const filters: TableFilter<AuditLogEntry>[] = [
  { key: 'action', label: 'Action', options: Object.entries(ACTIONS).map(([value, a]) => ({ value, label: a.label })), matches: (a, v) => a.action === v },
  { key: 'module', label: 'Module', options: MODULES.map((m) => ({ value: m.id, label: m.label })), matches: (a, v) => a.moduleId === v },
]

export default function AuditLogPage() {
  const query = useQuery({ queryKey: ['audit-log'], queryFn: auditService.list })
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const entries = useMemo(() => (query.data ?? []).filter((a) => {
    const day = a.timestamp.slice(0, 10)
    return (!from || day >= from) && (!to || day <= to)
  }), [query.data, from, to])

  const exportCsv = () => downloadCsv(`audit-${new Date().toISOString().slice(0, 10)}.csv`, [
    ['Date et heure', 'Utilisateur', 'Profil', 'Action', 'Module', 'Élément'],
    ...entries.map((a) => [formatDateTime(a.timestamp), a.userName, a.roleLabel, ACTIONS[a.action].label, moduleLabel(a.moduleId), a.target]),
  ])

  return (
    <>
      <PageHeader
        title="Audit et traçabilité" description="Journal des actions effectuées dans l’application (lecture seule)."
        actions={<Button variant="secondary" icon={<Download size={16} />} disabled={entries.length === 0} onClick={exportCsv}>Exporter (CSV)</Button>}
      />
      <DataTable
        data={entries} columns={columns} rowKey={(a) => a.id} pageSize={12}
        loading={query.isLoading} error={query.error} onRetry={() => query.refetch()}
        searchText={(a) => `${a.userName} ${a.target} ${moduleLabel(a.moduleId)}`} searchPlaceholder="Utilisateur, élément, module…" filters={filters}
        toolbar={<div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <input type="date" aria-label="Du" className={formStyles.control} style={{ width: 150 }} value={from} onChange={(e) => setFrom(e.target.value)} />
          <span>→</span>
          <input type="date" aria-label="Au" className={formStyles.control} style={{ width: 150 }} value={to} onChange={(e) => setTo(e.target.value)} />
        </div>}
      />
    </>
  )
}
