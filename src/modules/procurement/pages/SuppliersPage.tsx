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
import type { Supplier } from '@/core/types'
import { procurementService } from '../services/procurementService'

export default function SuppliersPage() {
  const query = useQuery({ queryKey: ['suppliers'], queryFn: procurementService.listSuppliers })
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ name: '', contact: '', phone: '', email: '', address: '' })
  const create = useAction(procurementService.createSupplier, { success: 'Fournisseur ajouté', onSuccess: () => { setOpen(false); setF({ name: '', contact: '', phone: '', email: '', address: '' }) } })
  const toggle = useAction(procurementService.setSupplierActive, { success: 'Fournisseur mis à jour' })
  const columns: Column<Supplier>[] = [
    { key: 'name', header: 'Fournisseur', render: (s) => <strong>{s.name}</strong> }, { key: 'contact', header: 'Contact' }, { key: 'phone', header: 'Téléphone' }, { key: 'email', header: 'Courriel' },
    { key: 'active', header: 'Statut', render: (s) => <Badge tone={s.active ? 'success' : 'neutral'}>{s.active ? 'Actif' : 'Désactivé'}</Badge> },
    { key: 'actions', header: '', align: 'right', render: (s) => <RequirePermission permission="procurement:manage"><Button variant="secondary" onClick={() => toggle.mutate({ id: s.id, active: !s.active })}>{s.active ? 'Désactiver' : 'Réactiver'}</Button></RequirePermission> },
  ]
  return (
    <>
      <PageHeader title="Fournisseurs" actions={<RequirePermission permission="procurement:manage"><Button icon={<Plus size={16} />} onClick={() => setOpen(true)}>Nouveau fournisseur</Button></RequirePermission>} />
      <DataTable data={query.data} columns={columns} rowKey={(s) => s.id} loading={query.isLoading} error={query.error} onRetry={() => query.refetch()} searchText={(s) => `${s.name} ${s.contact}`} searchPlaceholder="Nom, contact…" />
      <Modal open={open} title="Nouveau fournisseur" onClose={() => setOpen(false)} footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Annuler</Button><Button disabled={create.isPending} onClick={() => create.mutate(f)}>Ajouter</Button></>}>
        <div className={formStyles.form}>
          {(['name', 'contact', 'phone', 'email', 'address'] as const).map((k) => <FormField key={k} label={{ name: 'Nom', contact: 'Contact', phone: 'Téléphone', email: 'Courriel', address: 'Adresse' }[k]}><input className={formStyles.control} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></FormField>)}
        </div>
      </Modal>
    </>
  )
}
