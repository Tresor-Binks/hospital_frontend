import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CalendarPlus, LogIn, XCircle } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataTable, type Column, type TableFilter } from '@/components/data/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Tabs } from '@/components/ui/Tabs'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { RequirePermission } from '@/core/auth/RequirePermission'
import { useAction } from '@/core/api/useAction'
import type { Appointment } from '@/core/types'
import { formatDateTime } from '@/lib/format'
import { useNewParam } from '@/lib/useNewParam'
import { DOCTORS } from '@/mocks/shared'
import { AppointmentForm } from '../components/AppointmentForm'
import { APPOINTMENT_STATUS } from '../appointmentStatus'
import { appointmentService } from '../services/appointmentService'

type Period = 'today' | 'upcoming' | 'past' | 'all'
const isToday = (iso: string) => new Date(iso).toDateString() === new Date().toDateString()
const periodOf = (a: Appointment): Exclude<Period, 'all'> => (isToday(a.scheduledAt) ? 'today' : new Date(a.scheduledAt) > new Date() ? 'upcoming' : 'past')

const filters: TableFilter<Appointment>[] = [
  { key: 'status', label: 'Statut', options: Object.entries(APPOINTMENT_STATUS).map(([value, s]) => ({ value, label: s.label })), matches: (a, v) => a.status === v },
  { key: 'doctor', label: 'Médecin', options: DOCTORS.map((d) => ({ value: d, label: d })), matches: (a, v) => a.doctorName === v },
]

export default function AppointmentsPage() {
  const [creating, setCreating] = useNewParam()
  const [period, setPeriod] = useState<Period>('today')
  const [toCancel, setToCancel] = useState<Appointment | null>(null)

  const query = useQuery({ queryKey: ['appointments'], queryFn: appointmentService.list })
  const create = useAction(appointmentService.create, { success: 'Rendez-vous planifié', onSuccess: () => setCreating(false) })
  const checkIn = useAction(appointmentService.checkIn, { success: (a) => `${a.patientName} est en salle d’attente` })
  const cancel = useAction(appointmentService.cancel, { success: 'Rendez-vous annulé', onSuccess: () => setToCancel(null) })

  const all = query.data ?? []
  const data = useMemo(() => (period === 'all' ? all : all.filter((a) => periodOf(a) === period)), [all, period])
  const count = (p: Period) => (p === 'all' ? all.length : all.filter((a) => periodOf(a) === p).length)

  const columns: Column<Appointment>[] = [
    { key: 'scheduledAt', header: 'Date et heure', sortValue: (a) => a.scheduledAt, render: (a) => formatDateTime(a.scheduledAt) },
    { key: 'patientName', header: 'Patient', sortValue: (a) => a.patientName, render: (a) => <strong>{a.patientName}</strong> },
    { key: 'doctorName', header: 'Médecin' },
    { key: 'service', header: 'Service' },
    { key: 'reason', header: 'Motif', render: (a) => a.reason ?? '—' },
    { key: 'status', header: 'Statut', render: (a) => <StatusBadge status={a.status} map={APPOINTMENT_STATUS} /> },
    {
      key: 'actions', header: '', align: 'right',
      render: (a) => (
        <RequirePermission permission="appointments:manage">
          <div style={{ display: 'inline-flex', gap: 6 }}>
            {a.status === 'scheduled' && isToday(a.scheduledAt) && (
              <Button variant="secondary" icon={<LogIn size={15} />} disabled={checkIn.isPending} onClick={() => checkIn.mutate(a.id)}>Enregistrer l’arrivée</Button>
            )}
            {(a.status === 'scheduled' || a.status === 'checkedIn') && (
              <Button variant="ghost" iconOnly aria-label={`Annuler le rendez-vous de ${a.patientName}`} onClick={() => setToCancel(a)} icon={<XCircle size={16} />} />
            )}
          </div>
        </RequirePermission>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Rendez-vous" description="Planning des rendez-vous et enregistrement des arrivées."
        actions={<RequirePermission permission="appointments:manage"><Button icon={<CalendarPlus size={16} />} onClick={() => setCreating(true)}>Nouveau rendez-vous</Button></RequirePermission>}
      />
      <DataTable
        data={data} columns={columns} rowKey={(a) => a.id}
        loading={query.isLoading} error={query.error} onRetry={() => query.refetch()}
        searchText={(a) => `${a.patientName} ${a.doctorName} ${a.service} ${a.reason ?? ''}`} searchPlaceholder="Patient, médecin, service…"
        filters={filters} emptyTitle="Aucun rendez-vous" emptyHint="Aucun rendez-vous pour cette période."
        toolbar={<Tabs value={period} onChange={setPeriod} options={[
          { value: 'today', label: 'Aujourd’hui', count: count('today') }, { value: 'upcoming', label: 'À venir', count: count('upcoming') },
          { value: 'past', label: 'Passés', count: count('past') }, { value: 'all', label: 'Tous' },
        ]} />}
      />
      <Modal open={creating} title="Nouveau rendez-vous" onClose={() => setCreating(false)}>
        <AppointmentForm busy={create.isPending} onCancel={() => setCreating(false)} onSubmit={(v) => create.mutate(v)} />
      </Modal>
      <ConfirmDialog
        open={!!toCancel} title="Annuler le rendez-vous"
        message={toCancel ? `Annuler le rendez-vous de ${toCancel.patientName} (${formatDateTime(toCancel.scheduledAt)}) ?` : ''}
        confirmLabel="Annuler le rendez-vous" destructive busy={cancel.isPending}
        onConfirm={() => toCancel && cancel.mutate(toCancel.id)} onCancel={() => setToCancel(null)}
      />
    </>
  )
}
