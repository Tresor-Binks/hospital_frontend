import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CalendarPlus } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataTable, type Column } from '@/components/data/DataTable'
import { StatusBadge, type StatusMap } from '@/components/ui/StatusBadge'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { FormField, formStyles } from '@/components/forms/FormField'
import { RequirePermission } from '@/core/auth/RequirePermission'
import { useAction } from '@/core/api/useAction'
import type { LeaveRequest, LeaveStatus } from '@/core/types'
import { formatDate } from '@/lib/format'
import { hrService } from '../services/hrService'

const STATUS: StatusMap<LeaveStatus> = { requested: { label: 'En attente', tone: 'warning' }, approved: { label: 'Approuvé', tone: 'success' }, rejected: { label: 'Refusé', tone: 'danger' } }
const TYPES: LeaveRequest['type'][] = ['Congé annuel', 'Maladie', 'Maternité', 'Autre']

export default function LeavesPage() {
  const query = useQuery({ queryKey: ['leaves'], queryFn: hrService.listLeaves })
  const employees = useQuery({ queryKey: ['employees'], queryFn: hrService.listEmployees })
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ employeeId: '', type: TYPES[0], startDate: '', endDate: '', reason: '' })
  const create = useAction(hrService.createLeave, { success: 'Demande enregistrée', onSuccess: () => setOpen(false) })
  const decide = useAction(hrService.decideLeave, { success: 'Décision enregistrée' })
  const columns: Column<LeaveRequest>[] = [
    { key: 'employeeName', header: 'Employé', render: (l) => <strong>{l.employeeName}</strong> }, { key: 'type', header: 'Type' },
    { key: 'period', header: 'Période', render: (l) => `${formatDate(l.startDate)} → ${formatDate(l.endDate)}` }, { key: 'status', header: 'Statut', render: (l) => <StatusBadge status={l.status} map={STATUS} /> },
    { key: 'decidedBy', header: 'Décidé par', render: (l) => l.decidedBy ?? '—' },
    { key: 'actions', header: '', align: 'right', render: (l) => l.status === 'requested' && <RequirePermission permission="hr:manage"><span style={{ display: 'inline-flex', gap: 6 }}><Button disabled={decide.isPending} onClick={() => decide.mutate({ id: l.id, approve: true })}>Approuver</Button><Button variant="secondary" disabled={decide.isPending} onClick={() => decide.mutate({ id: l.id, approve: false })}>Refuser</Button></span></RequirePermission> },
  ]
  return (
    <>
      <PageHeader title="Congés" description="Un congé approuvé bloque les rendez-vous et les gardes du médecin ou de l’employé concerné."
        actions={<RequirePermission permission="hr:manage"><Button icon={<CalendarPlus size={16} />} onClick={() => setOpen(true)}>Nouvelle demande</Button></RequirePermission>} />
      <DataTable data={query.data} columns={columns} rowKey={(l) => l.id} loading={query.isLoading} error={query.error} onRetry={() => query.refetch()} searchText={(l) => l.employeeName} searchPlaceholder="Employé…" />
      <Modal open={open} title="Demande de congé" onClose={() => setOpen(false)} footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Annuler</Button><Button disabled={create.isPending} onClick={() => create.mutate(f)}>Enregistrer</Button></>}>
        <div className={formStyles.form}>
          <FormField label="Employé"><select className={formStyles.control} value={f.employeeId} onChange={(e) => setF({ ...f, employeeId: e.target.value })}><option value="">Choisir…</option>{employees.data?.filter((e) => e.status === 'active').map((e) => <option key={e.id} value={e.id}>{e.fullName}</option>)}</select></FormField>
          <FormField label="Type"><select className={formStyles.control} value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as LeaveRequest['type'] })}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></FormField>
          <div className={formStyles.grid2}>
            <FormField label="Début"><input type="date" className={formStyles.control} value={f.startDate} onChange={(e) => setF({ ...f, startDate: e.target.value })} /></FormField>
            <FormField label="Fin"><input type="date" className={formStyles.control} value={f.endDate} onChange={(e) => setF({ ...f, endDate: e.target.value })} /></FormField>
          </div>
        </div>
      </Modal>
    </>
  )
}
