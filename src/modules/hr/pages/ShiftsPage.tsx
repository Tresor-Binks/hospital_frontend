import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataTable, type Column } from '@/components/data/DataTable'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { FormField, formStyles } from '@/components/forms/FormField'
import { RequirePermission } from '@/core/auth/RequirePermission'
import { useAction } from '@/core/api/useAction'
import type { DutyShift } from '@/core/types'
import { formatDate } from '@/lib/format'
import { hrService } from '../services/hrService'

export default function ShiftsPage() {
  const query = useQuery({ queryKey: ['shifts'], queryFn: hrService.listShifts })
  const employees = useQuery({ queryKey: ['employees'], queryFn: hrService.listEmployees })
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ employeeId: '', date: new Date().toISOString().slice(0, 10), shift: 'Jour' as DutyShift['shift'] })
  const create = useAction(hrService.createShift, { success: 'Garde planifiée', onSuccess: () => setOpen(false) })
  const columns: Column<DutyShift>[] = [
    { key: 'date', header: 'Date', sortValue: (s) => s.date, render: (s) => formatDate(s.date) }, { key: 'employeeName', header: 'Employé', render: (s) => <strong>{s.employeeName}</strong> },
    { key: 'department', header: 'Service' }, { key: 'shift', header: 'Garde', render: (s) => <Badge tone={s.shift === 'Nuit' ? 'info' : 'neutral'}>{s.shift}</Badge> },
  ]
  return (
    <>
      <PageHeader title="Planning de garde" actions={<RequirePermission permission="hr:manage"><Button icon={<Plus size={16} />} onClick={() => setOpen(true)}>Planifier une garde</Button></RequirePermission>} />
      <DataTable data={query.data} columns={columns} rowKey={(s) => s.id} loading={query.isLoading} error={query.error} onRetry={() => query.refetch()} searchText={(s) => `${s.employeeName} ${s.department}`} searchPlaceholder="Employé, service…" />
      <Modal open={open} title="Planifier une garde" onClose={() => setOpen(false)} footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Annuler</Button><Button disabled={create.isPending} onClick={() => create.mutate(f)}>Planifier</Button></>}>
        <div className={formStyles.form}>
          <FormField label="Employé"><select className={formStyles.control} value={f.employeeId} onChange={(e) => setF({ ...f, employeeId: e.target.value })}><option value="">Choisir…</option>{employees.data?.filter((e) => e.status === 'active').map((e) => <option key={e.id} value={e.id}>{e.fullName}</option>)}</select></FormField>
          <div className={formStyles.grid2}>
            <FormField label="Date"><input type="date" className={formStyles.control} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></FormField>
            <FormField label="Garde"><select className={formStyles.control} value={f.shift} onChange={(e) => setF({ ...f, shift: e.target.value as DutyShift['shift'] })}><option>Jour</option><option>Nuit</option></select></FormField>
          </div>
        </div>
      </Modal>
    </>
  )
}
