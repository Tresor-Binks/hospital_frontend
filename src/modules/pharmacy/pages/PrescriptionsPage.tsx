import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { PackageCheck } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataTable, type Column } from '@/components/data/DataTable'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Tabs } from '@/components/ui/Tabs'
import { RequirePermission } from '@/core/auth/RequirePermission'
import { useAction } from '@/core/api/useAction'
import { formatDateTime, formatMoney } from '@/lib/format'
import { stockService } from '@/modules/stocks/services/stockService'
import { pharmacyService, type PrescriptionRow } from '../services/pharmacyService'

type Row = PrescriptionRow
type View = 'pending' | 'dispensed' | 'all'

function PaymentBadge({ p }: { p: Row }) {
  if (p.status === 'dispensed') return <Badge tone="neutral">Délivrée</Badge>
  if (p.invoiceCancelled) return <Badge tone="danger">Facture annulée</Badge>
  return p.invoicePaid ? <Badge tone="success">Payée : prête</Badge> : <Badge tone="warning">En attente de paiement</Badge>
}

export default function PrescriptionsPage() {
  const query = useQuery({ queryKey: ['prescriptions'], queryFn: pharmacyService.listPrescriptions, refetchInterval: 15_000 })
  const products = useQuery({ queryKey: ['products'], queryFn: stockService.listProducts })
  const [view, setView] = useState<View>('pending')
  const [openId, setOpenId] = useState<string | null>(null)
  const dispense = useAction(pharmacyService.dispense, { success: 'Ordonnance délivrée : stock mis à jour', onSuccess: () => setOpenId(null) })

  const all = query.data ?? []
  const data = useMemo(() => all.filter((p) => view === 'all' || p.status === view), [all, view])
  const selected = all.find((p) => p.id === openId)
  const stockOf = (id: string) => products.data?.find((p) => p.id === id)?.stockQuantity ?? 0
  const ready = !!selected && selected.status === 'pending' && selected.invoicePaid && selected.lines.every((l) => stockOf(l.productId) >= l.quantity)

  const columns: Column<Row>[] = [
    { key: 'number', header: 'Ordonnance', sortValue: (p) => p.number },
    { key: 'issuedAt', header: 'Prescrite le', sortValue: (p) => p.issuedAt, render: (p) => formatDateTime(p.issuedAt) },
    { key: 'patientName', header: 'Patient', sortValue: (p) => p.patientName, render: (p) => <strong>{p.patientName}</strong> },
    { key: 'doctorName', header: 'Médecin' },
    { key: 'lines', header: 'Médicaments', render: (p) => p.lines.map((l) => `${l.productName} ×${l.quantity}`).join(', ') },
    { key: 'state', header: 'État', render: (p) => <PaymentBadge p={p} /> },
  ]

  return (
    <>
      <PageHeader title="Ordonnances" description="Les médicaments sont délivrés une fois la facture réglée à la caisse. Cliquez sur une ordonnance pour la traiter." />
      <DataTable
        data={data} columns={columns} rowKey={(p) => p.id}
        loading={query.isLoading} error={query.error} onRetry={() => query.refetch()}
        searchText={(p) => `${p.number} ${p.patientName} ${p.doctorName}`} searchPlaceholder="N° d’ordonnance, patient…"
        emptyTitle="Aucune ordonnance" emptyHint="Aucune ordonnance dans cette catégorie." onRowClick={(p) => setOpenId(p.id)}
        toolbar={<Tabs value={view} onChange={setView} options={[
          { value: 'pending', label: 'À délivrer', count: all.filter((p) => p.status === 'pending').length },
          { value: 'dispensed', label: 'Délivrées', count: all.filter((p) => p.status === 'dispensed').length }, { value: 'all', label: 'Toutes' },
        ]} />}
      />
      <Modal
        open={!!selected} title={selected ? `Ordonnance ${selected.number}` : ''} onClose={() => setOpenId(null)}
        footer={selected && (
          <>
            <Button variant="secondary" onClick={() => setOpenId(null)}>Fermer</Button>
            {selected.status === 'pending' && (
              <RequirePermission permission="pharmacy:manage">
                <Button icon={<PackageCheck size={16} />} disabled={!ready || dispense.isPending} onClick={() => dispense.mutate(selected.id)}>Délivrer les médicaments</Button>
              </RequirePermission>
            )}
          </>
        )}
      >
        {selected && (
          <div style={{ display: 'grid', gap: 12 }}>
            <div><strong>{selected.patientName}</strong><div style={{ color: 'var(--text-muted)', fontSize: 13 }}>Prescrite par {selected.doctorName} · <PaymentBadge p={selected} /></div></div>
            <table>
              <tbody>
                {selected.lines.map((l) => {
                  const stock = stockOf(l.productId)
                  return (
                    <tr key={l.productId}>
                      <td style={{ padding: '8px 0' }}><strong>{l.productName}</strong> × {l.quantity}<div style={{ color: 'var(--text-muted)', fontSize: 13 }}>{l.posology || 'Posologie non précisée'}</div></td>
                      <td style={{ textAlign: 'right' }}>{selected.status === 'pending' && (stock >= l.quantity ? <Badge tone="success">{stock} en stock</Badge> : <Badge tone="danger">Stock insuffisant ({stock})</Badge>)}</td>
                      <td style={{ textAlign: 'right' }}>{formatMoney(l.quantity * l.unitPrice)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {selected.status === 'pending' && !selected.invoicePaid && <p style={{ color: 'var(--warning)' }}>{selected.invoiceCancelled ? 'La facture a été annulée : l’ordonnance ne peut pas être délivrée.' : 'En attente du paiement à la caisse.'}</p>}
            {selected.status === 'dispensed' && <p style={{ color: 'var(--text-muted)' }}>Délivrée le {selected.dispensedAt && formatDateTime(selected.dispensedAt)} par {selected.dispensedBy}.</p>}
          </div>
        )}
      </Modal>
    </>
  )
}
