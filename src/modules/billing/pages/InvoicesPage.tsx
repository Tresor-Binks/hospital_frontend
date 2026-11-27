import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { FilePlus } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataTable, type Column } from '@/components/data/DataTable'
import { StatusBadge, type StatusMap } from '@/components/ui/StatusBadge'
import { Tabs } from '@/components/ui/Tabs'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { FormField, formStyles } from '@/components/forms/FormField'
import { RequirePermission } from '@/core/auth/RequirePermission'
import { useAction } from '@/core/api/useAction'
import type { Invoice, InvoiceStatus } from '@/core/types'
import { formatDate, formatMoney } from '@/lib/format'
import { useNewParam } from '@/lib/useNewParam'
import { InvoiceForm } from '../components/InvoiceForm'
import { invoiceBalance, invoiceService } from '../services/invoiceService'

const STATUS: StatusMap<InvoiceStatus> = {
  draft: { label: 'Brouillon', tone: 'neutral' },
  issued: { label: 'À encaisser', tone: 'info' },
  partiallyPaid: { label: 'Partiellement payée', tone: 'warning' },
  paid: { label: 'Payée', tone: 'success' },
  cancelled: { label: 'Annulée', tone: 'danger' },
}
type View = 'due' | 'paid' | 'cancelled' | 'all'
const inView = (i: Invoice, v: View) => v === 'all' || (v === 'due' ? i.status === 'issued' || i.status === 'partiallyPaid' : i.status === (v === 'paid' ? 'paid' : 'cancelled'))

export default function InvoicesPage() {
  const query = useQuery({ queryKey: ['invoices'], queryFn: invoiceService.list })
  const [creating, setCreating] = useNewParam()
  const [view, setView] = useState<View>('all')
  const [selected, setSelected] = useState<Invoice | null>(null)
  const [cancelling, setCancelling] = useState<Invoice | null>(null)
  const [reason, setReason] = useState('')

  const create = useAction(invoiceService.create, { success: (i) => `Facture ${i.number} émise`, onSuccess: () => setCreating(false) })
  const cancel = useAction(invoiceService.cancel, { success: 'Facture annulée', onSuccess: () => { setCancelling(null); setSelected(null); setReason('') } })

  const all = query.data ?? []
  const data = useMemo(() => all.filter((i) => inView(i, view)), [all, view])
  const count = (v: View) => all.filter((i) => inView(i, v)).length

  const columns: Column<Invoice>[] = [
    { key: 'number', header: 'N° facture', sortValue: (i) => i.number },
    { key: 'issuedAt', header: 'Date', sortValue: (i) => i.issuedAt, render: (i) => formatDate(i.issuedAt) },
    { key: 'patientName', header: 'Patient', sortValue: (i) => i.patientName, render: (i) => <strong>{i.patientName}</strong> },
    { key: 'total', header: 'Total', align: 'right', sortValue: (i) => i.total, render: (i) => formatMoney(i.total) },
    { key: 'balance', header: 'Reste à payer', align: 'right', sortValue: (i) => invoiceBalance(i), render: (i) => (i.status === 'cancelled' ? '—' : formatMoney(invoiceBalance(i))) },
    { key: 'status', header: 'Statut', render: (i) => <StatusBadge status={i.status} map={STATUS} /> },
  ]

  return (
    <>
      <PageHeader
        title="Facturation" description="Factures des patients. Les factures de consultation sont émises automatiquement par les médecins."
        actions={<RequirePermission permission="billing:manage"><Button icon={<FilePlus size={16} />} onClick={() => setCreating(true)}>Nouvelle facture</Button></RequirePermission>}
      />
      <DataTable
        data={data} columns={columns} rowKey={(i) => i.id}
        loading={query.isLoading} error={query.error} onRetry={() => query.refetch()}
        searchText={(i) => `${i.number} ${i.patientName}`} searchPlaceholder="N° de facture, patient…" onRowClick={setSelected}
        toolbar={<Tabs value={view} onChange={setView} options={[
          { value: 'all', label: 'Toutes', count: count('all') }, { value: 'due', label: 'À encaisser', count: count('due') },
          { value: 'paid', label: 'Payées', count: count('paid') }, { value: 'cancelled', label: 'Annulées', count: count('cancelled') },
        ]} />}
      />

      <Modal open={creating} title="Nouvelle facture" onClose={() => setCreating(false)}>
        <InvoiceForm busy={create.isPending} onCancel={() => setCreating(false)} onSubmit={(v) => create.mutate(v)} />
      </Modal>

      <Modal
        open={!!selected} title={selected ? `Facture ${selected.number}` : ''} onClose={() => setSelected(null)}
        footer={selected && (
          <>
            {selected.status !== 'cancelled' && selected.amountPaid === 0 && (
              <RequirePermission permission="billing:manage"><Button variant="danger" onClick={() => setCancelling(selected)}>Annuler la facture</Button></RequirePermission>
            )}
            <Button variant="secondary" onClick={() => setSelected(null)}>Fermer</Button>
          </>
        )}
      >
        {selected && (
          <>
            <p style={{ marginBottom: 12 }}><strong>{selected.patientName}</strong> · {formatDate(selected.issuedAt)} · <StatusBadge status={selected.status} map={STATUS} /></p>
            <table>
              <tbody>
                {selected.lines.map((l, idx) => (
                  <tr key={idx}><td style={{ padding: '6px 0' }}>{l.label} × {l.quantity}</td><td style={{ textAlign: 'right' }}>{formatMoney(l.quantity * l.unitPrice)}</td></tr>
                ))}
                <tr><td style={{ paddingTop: 10 }}><strong>Total</strong></td><td style={{ textAlign: 'right', paddingTop: 10 }}><strong>{formatMoney(selected.total)}</strong></td></tr>
                <tr><td>Déjà payé</td><td style={{ textAlign: 'right' }}>{formatMoney(selected.amountPaid)}</td></tr>
              </tbody>
            </table>
            {selected.cancelReason && <p style={{ marginTop: 12, color: 'var(--danger)' }}>Motif d’annulation : {selected.cancelReason}</p>}
          </>
        )}
      </Modal>

      <Modal
        open={!!cancelling} title="Annuler la facture" onClose={() => setCancelling(null)}
        footer={<><Button variant="secondary" onClick={() => setCancelling(null)}>Retour</Button><Button variant="danger" disabled={cancel.isPending} onClick={() => cancelling && cancel.mutate({ id: cancelling.id, reason })}>Confirmer l’annulation</Button></>}
      >
        <FormField label={`Motif d’annulation de ${cancelling?.number ?? ''}`}>
          <input className={formStyles.control} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ex. erreur de saisie" />
        </FormField>
      </Modal>
    </>
  )
}
