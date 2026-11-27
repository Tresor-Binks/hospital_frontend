import { useQuery } from '@tanstack/react-query'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataTable, type Column } from '@/components/data/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import type { Appointment } from '@/core/types'
import { formatTime } from '@/lib/format'
import { APPOINTMENT_STATUS } from '../appointmentStatus'
import { appointmentService } from '../services/appointmentService'

export default function QueuePage() {
  // La file se rafraîchit seule : la réception et les médecins la voient évoluer.
  const query = useQuery({ queryKey: ['appointments', 'queue'], queryFn: appointmentService.queue, refetchInterval: 15_000 })
  const rank = new Map((query.data ?? []).map((a, i) => [a.id, i + 1]))

  const columns: Column<Appointment>[] = [
    { key: 'rank', header: 'Ordre', render: (a) => `#${rank.get(a.id)}` },
    { key: 'patientName', header: 'Patient', render: (a) => <strong>{a.patientName}</strong> },
    { key: 'checkedInAt', header: 'Arrivé à', render: (a) => (a.checkedInAt ? formatTime(a.checkedInAt) : '—') },
    { key: 'service', header: 'Service' },
    { key: 'doctorName', header: 'Médecin' },
    { key: 'reason', header: 'Motif', render: (a) => a.reason ?? '—' },
    { key: 'status', header: 'Statut', render: (a) => <StatusBadge status={a.status} map={APPOINTMENT_STATUS} /> },
  ]
  return (
    <>
      <PageHeader title="File d’attente" description="Patients présents, par ordre d’arrivée. La liste se met à jour automatiquement." />
      <DataTable
        data={query.data} columns={columns} rowKey={(a) => a.id} pageSize={12}
        loading={query.isLoading} error={query.error} onRetry={() => query.refetch()}
        emptyTitle="Personne en attente" emptyHint="Aucun patient n’est actuellement dans la file."
      />
    </>
  )
}
