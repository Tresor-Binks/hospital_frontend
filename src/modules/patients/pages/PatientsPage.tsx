import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Archive, ArchiveRestore, Pencil, Plus } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataTable, type Column, type TableFilter } from '@/components/data/DataTable'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { RequirePermission } from '@/core/auth/RequirePermission'
import { useAction } from '@/core/api/useAction'
import type { Patient } from '@/core/types'
import { computeAge, formatDate } from '@/lib/format'
import { useNewParam } from '@/lib/useNewParam'
import { PatientForm } from '../components/PatientForm'
import { patientService } from '../services/patientService'

const filters: TableFilter<Patient>[] = [
  { key: 'status', label: 'Statut', options: [{ value: 'active', label: 'Actifs' }, { value: 'archived', label: 'Archivés' }], matches: (p, v) => p.status === v },
  { key: 'gender', label: 'Sexe', options: [{ value: 'F', label: 'Féminin' }, { value: 'M', label: 'Masculin' }], matches: (p, v) => p.gender === v },
]

export default function PatientsPage() {
  const [creating, setCreating] = useNewParam()
  const [editing, setEditing] = useState<Patient | null>(null)
  const [toArchive, setToArchive] = useState<Patient | null>(null)

  const query = useQuery({ queryKey: ['patients'], queryFn: patientService.list })
  const createAction = useAction(patientService.create, { success: (p) => `Dossier ${p.recordNumber} créé`, onSuccess: () => setCreating(false) })
  const updateAction = useAction(patientService.update, { success: 'Dossier mis à jour', onSuccess: () => setEditing(null) })
  const archiveAction = useAction(patientService.setArchived, { success: (_, ) => 'Statut du dossier mis à jour', onSuccess: () => setToArchive(null) })

  const columns: Column<Patient>[] = [
    { key: 'recordNumber', header: 'N° dossier', sortValue: (p) => p.recordNumber },
    { key: 'name', header: 'Patient', sortValue: (p) => `${p.lastName} ${p.firstName}`, render: (p) => <strong>{p.lastName.toUpperCase()} {p.firstName}</strong> },
    { key: 'age', header: 'Âge', sortValue: (p) => computeAge(p.birthDate), render: (p) => `${computeAge(p.birthDate)} ans` },
    { key: 'gender', header: 'Sexe', render: (p) => (p.gender === 'F' ? 'Féminin' : 'Masculin') },
    { key: 'phone', header: 'Téléphone' },
    { key: 'insurer', header: 'Assurance', render: (p) => p.insurer ?? '—' },
    { key: 'createdAt', header: 'Enregistré le', sortValue: (p) => p.createdAt, render: (p) => formatDate(p.createdAt) },
    { key: 'status', header: 'Statut', render: (p) => <Badge tone={p.status === 'active' ? 'success' : 'neutral'}>{p.status === 'active' ? 'Actif' : 'Archivé'}</Badge> },
    {
      key: 'actions', header: '', align: 'right',
      render: (p) => (
        <RequirePermission permission="patients:manage">
          <div style={{ display: 'inline-flex', gap: 4 }}>
            <Button variant="ghost" iconOnly aria-label={`Modifier ${p.lastName}`} onClick={() => setEditing(p)} icon={<Pencil size={16} />} />
            {p.status === 'active'
              ? <Button variant="ghost" iconOnly aria-label={`Archiver ${p.lastName}`} onClick={() => setToArchive(p)} icon={<Archive size={16} />} />
              : <Button variant="ghost" iconOnly aria-label={`Restaurer ${p.lastName}`} onClick={() => archiveAction.mutate({ id: p.id, archived: false })} icon={<ArchiveRestore size={16} />} />}
          </div>
        </RequirePermission>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Patients"
        description="Dossiers patients de l’établissement."
        actions={
          <RequirePermission permission="patients:manage">
            <Button icon={<Plus size={16} />} onClick={() => setCreating(true)}>Nouveau patient</Button>
          </RequirePermission>
        }
      />
      <DataTable
        data={query.data} columns={columns} rowKey={(p) => p.id}
        loading={query.isLoading} error={query.error} onRetry={() => query.refetch()}
        searchText={(p) => `${p.lastName} ${p.firstName} ${p.recordNumber} ${p.phone}`} searchPlaceholder="Nom, n° de dossier, téléphone…"
        filters={filters}
      />
      <Modal open={creating} title="Nouveau patient" onClose={() => setCreating(false)}>
        <PatientForm onSubmit={(v) => createAction.mutateAsync(v).catch(() => undefined)} onCancel={() => setCreating(false)} />
      </Modal>
      <Modal open={!!editing} title={editing ? `Modifier ${editing.recordNumber}` : ''} onClose={() => setEditing(null)}>
        {editing && <PatientForm initial={editing} onSubmit={(v) => updateAction.mutateAsync({ id: editing.id, input: v }).catch(() => undefined)} onCancel={() => setEditing(null)} />}
      </Modal>
      <ConfirmDialog
        open={!!toArchive} title="Archiver le dossier"
        message={toArchive ? `Archiver le dossier de ${toArchive.firstName} ${toArchive.lastName} ? Il ne sera plus proposé pour une admission ou un rendez-vous, mais pourra être restauré.` : ''}
        confirmLabel="Archiver" destructive busy={archiveAction.isPending}
        onConfirm={() => toArchive && archiveAction.mutate({ id: toArchive.id, archived: true })} onCancel={() => setToArchive(null)}
      />
    </>
  )
}
