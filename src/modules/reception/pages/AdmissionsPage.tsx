import { useQuery } from '@tanstack/react-query'
import { UserPlus } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataTable, type Column, type TableFilter } from '@/components/data/DataTable'
import { StatusBadge, type StatusMap } from '@/components/ui/StatusBadge'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { RequirePermission } from '@/core/auth/RequirePermission'
import { useAction } from '@/core/api/useAction'
import type { Admission, AdmissionStatus } from '@/core/types'
import { formatDateTime } from '@/lib/format'
import { useNewParam } from '@/lib/useNewParam'
import { SERVICES } from '@/mocks/shared'
import { AdmissionForm } from '../components/AdmissionForm'
import { admissionService } from '../services/admissionService'

const STATUS: StatusMap<AdmissionStatus> = {
  waiting: { label: 'En attente', tone: 'warning' },
  admitted: { label: 'En consultation', tone: 'info' },
  discharged: { label: 'Sorti', tone: 'neutral' },
}

const columns: Column<Admission>[] = [
  { key: 'arrivedAt', header: 'Arrivée', sortValue: (a) => a.arrivedAt, render: (a) => formatDateTime(a.arrivedAt) },
  { key: 'patientName', header: 'Patient', sortValue: (a) => a.patientName, render: (a) => <strong>{a.patientName}</strong> },
  { key: 'service', header: 'Service' },
  { key: 'reason', header: 'Motif' },
  { key: 'status', header: 'Statut', render: (a) => <StatusBadge status={a.status} map={STATUS} /> },
]

const filters: TableFilter<Admission>[] = [
  { key: 'status', label: 'Statut', options: Object.entries(STATUS).map(([value, s]) => ({ value, label: s.label })), matches: (a, v) => a.status === v },
  { key: 'service', label: 'Service', options: SERVICES.map((s) => ({ value: s, label: s })), matches: (a, v) => a.service === v },
]

export default function AdmissionsPage() {
  const [creating, setCreating] = useNewParam()
  const query = useQuery({ queryKey: ['admissions'], queryFn: admissionService.list })
  const create = useAction(admissionService.createWalkIn, { success: (a) => `${a.patientName} est en salle d’attente`, onSuccess: () => setCreating(false) })

  return (
    <>
      <PageHeader
        title="Accueil et admissions"
        description="Arrivées des patients. Les patients avec rendez-vous s’enregistrent depuis la page Rendez-vous."
        actions={<RequirePermission permission="reception:manage"><Button icon={<UserPlus size={16} />} onClick={() => setCreating(true)}>Nouvelle admission</Button></RequirePermission>}
      />
      <DataTable
        data={query.data} columns={columns} rowKey={(a) => a.id}
        loading={query.isLoading} error={query.error} onRetry={() => query.refetch()}
        searchText={(a) => `${a.patientName} ${a.reason} ${a.service}`} searchPlaceholder="Patient, motif, service…"
        filters={filters}
      />
      <Modal open={creating} title="Nouvelle admission (sans rendez-vous)" onClose={() => setCreating(false)}>
        <AdmissionForm busy={create.isPending} onCancel={() => setCreating(false)} onSubmit={(v) => create.mutate(v)} />
      </Modal>
    </>
  )
}
