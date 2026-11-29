import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { UserPlus } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataTable, type Column } from '@/components/data/DataTable'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { FormField, formStyles } from '@/components/forms/FormField'
import { RequirePermission } from '@/core/auth/RequirePermission'
import { useAction } from '@/core/api/useAction'
import type { Employee } from '@/core/types'
import { formatDate } from '@/lib/format'
import { hrService } from '../services/hrService'

export default function EmployeesPage() {
  const query = useQuery({ queryKey: ['employees'], queryFn: hrService.listEmployees })
  const [open, setOpen] = useState(false)
  const blank = { fullName: '', jobTitle: '', department: '', phone: '', hireDate: new Date().toISOString().slice(0, 10) }
  const [f, setF] = useState(blank)
  const create = useAction(hrService.createEmployee, { success: 'Employé ajouté', onSuccess: () => { setOpen(false); setF(blank) } })
  const setStatus = useAction(hrService.setEmployeeStatus, { success: 'Statut mis à jour' })
  const columns: Column<Employee>[] = [
    { key: 'fullName', header: 'Nom', sortValue: (e) => e.fullName, render: (e) => <strong>{e.fullName}</strong> }, { key: 'jobTitle', header: 'Fonction' }, { key: 'department', header: 'Service' }, { key: 'phone', header: 'Téléphone' },
    { key: 'hireDate', header: 'Embauché le', render: (e) => formatDate(e.hireDate) }, { key: 'status', header: 'Statut', render: (e) => <Badge tone={e.status === 'active' ? 'success' : 'neutral'}>{e.status === 'active' ? 'En poste' : 'Parti'}</Badge> },
    { key: 'actions', header: '', align: 'right', render: (e) => <RequirePermission permission="hr:manage"><Button variant="secondary" onClick={() => setStatus.mutate({ id: e.id, status: e.status === 'active' ? 'left' : 'active' })}>{e.status === 'active' ? 'Enregistrer le départ' : 'Réintégrer'}</Button></RequirePermission> },
  ]
  return (
    <>
      <PageHeader title="Personnel" actions={<RequirePermission permission="hr:manage"><Button icon={<UserPlus size={16} />} onClick={() => setOpen(true)}>Nouvel employé</Button></RequirePermission>} />
      <DataTable data={query.data} columns={columns} rowKey={(e) => e.id} loading={query.isLoading} error={query.error} onRetry={() => query.refetch()} searchText={(e) => `${e.fullName} ${e.jobTitle} ${e.department}`} searchPlaceholder="Nom, fonction, service…" />
      <Modal open={open} title="Nouvel employé" onClose={() => setOpen(false)} footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Annuler</Button><Button disabled={create.isPending} onClick={() => create.mutate(f)}>Ajouter</Button></>}>
        <div className={formStyles.form}>
          <FormField label="Nom complet"><input className={formStyles.control} value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} /></FormField>
          <div className={formStyles.grid2}>
            <FormField label="Fonction"><input className={formStyles.control} value={f.jobTitle} onChange={(e) => setF({ ...f, jobTitle: e.target.value })} /></FormField>
            <FormField label="Service"><input className={formStyles.control} value={f.department} onChange={(e) => setF({ ...f, department: e.target.value })} /></FormField>
            <FormField label="Téléphone"><input className={formStyles.control} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></FormField>
            <FormField label="Date d’embauche"><input type="date" className={formStyles.control} value={f.hireDate} onChange={(e) => setF({ ...f, hireDate: e.target.value })} /></FormField>
          </div>
        </div>
      </Modal>
    </>
  )
}
