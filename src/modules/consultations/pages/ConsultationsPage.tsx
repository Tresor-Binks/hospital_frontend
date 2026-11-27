import { useQuery } from '@tanstack/react-query'
import { Clock, PlayCircle, Stethoscope } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataTable, type Column, type TableFilter } from '@/components/data/DataTable'
import { Loader } from '@/components/feedback/Loader'
import { StatusBadge, type StatusMap } from '@/components/ui/StatusBadge'
import { Button } from '@/components/ui/Button'
import { RequirePermission } from '@/core/auth/RequirePermission'
import { useAuth } from '@/core/auth/AuthContext'
import { useAction } from '@/core/api/useAction'
import type { Consultation, ConsultationStatus } from '@/core/types'
import { formatDateTime, formatTime } from '@/lib/format'
import { DOCTORS } from '@/mocks/shared'
import { appointmentService } from '@/modules/appointments/services/appointmentService'
import { consultationService } from '../services/consultationService'
import styles from './consultations.module.css'

export const CONSULTATION_STATUS: StatusMap<ConsultationStatus> = {
  inProgress: { label: 'En cours', tone: 'warning' },
  completed: { label: 'Terminée', tone: 'success' },
  followUp: { label: 'Suivi à prévoir', tone: 'info' },
}

const waitingMinutes = (iso?: string) => (iso ? Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000)) : 0)

function PatientQueue() {
  const navigate = useNavigate()
  const queue = useQuery({ queryKey: ['appointments', 'queue'], queryFn: appointmentService.queue, refetchInterval: 15_000 })
  const start = useAction(consultationService.start, { onSuccess: (c) => navigate(`/consultations/${c.id}`) })

  if (queue.isLoading) return <Loader />
  const items = queue.data ?? []
  return (
    <section>
      <h2 className={styles.sectionTitle}><Clock size={18} /> Patients à voir ({items.length})</h2>
      {items.length === 0 ? (
        <div className={styles.empty}>Aucun patient en salle d’attente pour le moment.</div>
      ) : (
        <div className={styles.queue}>
          {items.map((a, index) => (
            <div key={a.id} className={`${styles.ticket} ${a.status === 'inConsultation' ? styles.ticketActive : ''}`}>
              <div className={styles.ticketHead}>
                <div>
                  <div className={styles.ticketName}>{a.patientName}</div>
                  <div className={styles.muted}>{a.service} · {a.doctorName}</div>
                </div>
                <span className={styles.muted}>#{index + 1}</span>
              </div>
              <div>{a.reason ?? 'Motif non précisé'}</div>
              <div className={styles.muted}>Arrivé à {a.checkedInAt ? formatTime(a.checkedInAt) : '—'} · attend depuis {waitingMinutes(a.checkedInAt)} min</div>
              <Button
                icon={<PlayCircle size={16} />} variant={a.status === 'inConsultation' ? 'primary' : 'secondary'}
                disabled={start.isPending} onClick={() => start.mutate(a.id)}
              >
                {a.status === 'inConsultation' ? 'Reprendre la consultation' : 'Démarrer la consultation'}
              </Button>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

export default function ConsultationsPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const query = useQuery({ queryKey: ['consultations'], queryFn: consultationService.list })

  const columns: Column<Consultation>[] = [
    { key: 'date', header: 'Date', sortValue: (c) => c.date, render: (c) => formatDateTime(c.date) },
    { key: 'patientName', header: 'Patient', sortValue: (c) => c.patientName, render: (c) => <strong>{c.patientName}</strong> },
    { key: 'doctorName', header: 'Médecin' },
    { key: 'reason', header: 'Motif' },
    { key: 'diagnosis', header: 'Diagnostic', render: (c) => c.diagnosis ?? '—' },
    { key: 'status', header: 'Statut', render: (c) => <StatusBadge status={c.status} map={CONSULTATION_STATUS} /> },
  ]
  const filters: TableFilter<Consultation>[] = [
    { key: 'status', label: 'Statut', options: Object.entries(CONSULTATION_STATUS).map(([value, s]) => ({ value, label: s.label })), matches: (c, v) => c.status === v },
    ...(user?.roleId === 'doctor' ? [] : [{ key: 'doctor', label: 'Médecin', options: DOCTORS.map((d) => ({ value: d, label: d })), matches: (c: Consultation, v: string) => c.doctorName === v }]),
  ]

  return (
    <>
      <PageHeader title="Consultations" description={user?.roleId === 'doctor' ? 'Votre salle d’attente et l’historique de vos consultations.' : 'Historique des consultations.'} />
      <RequirePermission permission="consultations:manage"><PatientQueue /></RequirePermission>
      <h2 className={styles.sectionTitle}><Stethoscope size={18} /> Historique</h2>
      <DataTable
        data={query.data} columns={columns} rowKey={(c) => c.id}
        loading={query.isLoading} error={query.error} onRetry={() => query.refetch()}
        searchText={(c) => `${c.patientName} ${c.doctorName} ${c.reason} ${c.diagnosis ?? ''}`} searchPlaceholder="Patient, motif, diagnostic…"
        filters={filters} onRowClick={(c) => navigate(`/consultations/${c.id}`)}
      />
    </>
  )
}
