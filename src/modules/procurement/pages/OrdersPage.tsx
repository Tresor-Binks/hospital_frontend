import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Plus, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataTable, type Column } from '@/components/data/DataTable'
import { StatusBadge, type StatusMap } from '@/components/ui/StatusBadge'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Tabs } from '@/components/ui/Tabs'
import { FormField, formStyles } from '@/components/forms/FormField'
import { RequirePermission } from '@/core/auth/RequirePermission'
import { useAction } from '@/core/api/useAction'
import type { PurchaseOrder, PurchaseStatus } from '@/core/types'
import { formatDate, formatMoney } from '@/lib/format'
import { useNewParam } from '@/lib/useNewParam'
import { stockService } from '@/modules/stocks/services/stockService'
import { orderTotal, procurementService } from '../services/procurementService'

const STATUS: StatusMap<PurchaseStatus> = { draft: { label: 'Brouillon', tone: 'neutral' }, ordered: { label: 'Commandée', tone: 'info' }, partial: { label: 'Livrée en partie', tone: 'warning' }, received: { label: 'Livrée : à payer', tone: 'warning' }, paid: { label: 'Payée', tone: 'success' }, cancelled: { label: 'Annulée', tone: 'danger' } }
type View = 'open' | 'closed' | 'all'
interface Row { productId: string; quantity: string; unitCost: string }

export default function OrdersPage() {
  const query = useQuery({ queryKey: ['purchase-orders'], queryFn: procurementService.listOrders })
  const suppliers = useQuery({ queryKey: ['suppliers'], queryFn: procurementService.listSuppliers })
  const products = useQuery({ queryKey: ['products'], queryFn: stockService.listProducts })
  const [creating, setCreating] = useNewParam()
  const [view, setView] = useState<View>('open')
  const [supplierId, setSupplierId] = useState('')
  const [rows, setRows] = useState<Row[]>([{ productId: '', quantity: '10', unitCost: '' }])
  const [receiving, setReceiving] = useState<PurchaseOrder | null>(null)
  const [qty, setQty] = useState<Record<string, string>>({})
  const [paying, setPaying] = useState<PurchaseOrder | null>(null)
  const [account, setAccount] = useState<'571' | '521'>('521')

  const create = useAction(procurementService.createOrder, { success: (o) => `Commande ${o.number} créée`, onSuccess: () => { setCreating(false); setRows([{ productId: '', quantity: '10', unitCost: '' }]); setSupplierId('') } })
  const send = useAction(procurementService.send, { success: 'Commande envoyée au fournisseur' })
  const cancel = useAction(procurementService.cancel, { success: 'Commande annulée' })
  const receive = useAction(procurementService.receive, { success: 'Réception enregistrée : stock mis à jour', onSuccess: () => setReceiving(null) })
  const pay = useAction(procurementService.pay, { success: 'Fournisseur payé : écritures comptables générées', onSuccess: () => setPaying(null) })

  const all = query.data ?? []
  const data = useMemo(() => all.filter((o) => view === 'all' || (view === 'open') === !['paid', 'cancelled'].includes(o.status)), [all, view])
  const total = rows.reduce((s, r) => s + (Number(r.quantity) || 0) * (Number(r.unitCost) || 0), 0)

  const columns: Column<PurchaseOrder>[] = [
    { key: 'number', header: 'Commande' }, { key: 'createdAt', header: 'Date', render: (o) => formatDate(o.createdAt) }, { key: 'supplierName', header: 'Fournisseur', render: (o) => <strong>{o.supplierName}</strong> },
    { key: 'total', header: 'Montant', align: 'right', render: (o) => formatMoney(orderTotal(o)) }, { key: 'status', header: 'Statut', render: (o) => <StatusBadge status={o.status} map={STATUS} /> },
    { key: 'actions', header: '', align: 'right', render: (o) => (
      <span style={{ display: 'inline-flex', gap: 6 }}>
        <RequirePermission permission="procurement:manage">
          {o.status === 'draft' && <Button onClick={() => send.mutate(o.id)}>Envoyer</Button>}
          {(o.status === 'ordered' || o.status === 'partial') && <Button onClick={() => { setReceiving(o); setQty({}) }}>Réceptionner</Button>}
          {(o.status === 'draft' || (o.status === 'ordered' && !o.receptions.length)) && <Button variant="ghost" onClick={() => cancel.mutate(o.id)}>Annuler</Button>}
        </RequirePermission>
        {o.status === 'received' && <RequirePermission permission="accounting:manage"><Button onClick={() => setPaying(o)}>Payer</Button></RequirePermission>}
      </span>) },
  ]
  return (
    <>
      <PageHeader title="Commandes fournisseurs" description="Commande, réception (qui alimente le stock) puis paiement par la comptabilité."
        actions={<RequirePermission permission="procurement:manage"><Button icon={<Plus size={16} />} onClick={() => setCreating(true)}>Nouvelle commande</Button></RequirePermission>} />
      <DataTable data={data} columns={columns} rowKey={(o) => o.id} loading={query.isLoading} error={query.error} onRetry={() => query.refetch()} searchText={(o) => `${o.number} ${o.supplierName}`} searchPlaceholder="N°, fournisseur…"
        toolbar={<Tabs value={view} onChange={setView} options={[{ value: 'open', label: 'En cours' }, { value: 'closed', label: 'Soldées' }, { value: 'all', label: 'Toutes' }]} />} />
      <Modal open={creating} title="Nouvelle commande" onClose={() => setCreating(false)} footer={<><Button variant="secondary" onClick={() => setCreating(false)}>Annuler</Button><Button disabled={create.isPending} onClick={() => create.mutate({ supplierId, lines: rows.filter((r) => r.productId).map((r) => ({ productId: r.productId, quantity: Number(r.quantity), unitCost: Number(r.unitCost) })) })}>Créer le brouillon</Button></>}>
        <div className={formStyles.form}>
          <FormField label="Fournisseur"><select className={formStyles.control} value={supplierId} onChange={(e) => setSupplierId(e.target.value)}><option value="">Choisir…</option>{suppliers.data?.filter((s) => s.active).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></FormField>
          {rows.map((r, i) => (
            <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 80px 100px 36px', gap: 8 }}>
              <select aria-label="Produit" className={formStyles.control} value={r.productId} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, productId: e.target.value } : x)))}><option value="">Produit…</option>{products.data?.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
              <input aria-label="Quantité" type="number" min={1} className={formStyles.control} value={r.quantity} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, quantity: e.target.value } : x)))} />
              <input aria-label="Coût unitaire" type="number" min={1} placeholder="Coût" className={formStyles.control} value={r.unitCost} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, unitCost: e.target.value } : x)))} />
              <Button variant="ghost" iconOnly aria-label="Retirer" disabled={rows.length === 1} onClick={() => setRows(rows.filter((_, j) => j !== i))} icon={<Trash2 size={16} />} />
            </div>))}
          <Button variant="secondary" icon={<Plus size={16} />} onClick={() => setRows([...rows, { productId: '', quantity: '10', unitCost: '' }])}>Ajouter un produit</Button>
          <div style={{ textAlign: 'right', fontWeight: 700 }}>Total : {formatMoney(total)}</div>
        </div>
      </Modal>
      <Modal open={!!receiving} title={receiving ? `Réception ${receiving.number}` : ''} onClose={() => setReceiving(null)} footer={<><Button variant="secondary" onClick={() => setReceiving(null)}>Annuler</Button><Button disabled={receive.isPending} onClick={() => receiving && receive.mutate({ id: receiving.id, quantities: Object.fromEntries(Object.entries(qty).map(([k, v]) => [k, Number(v) || 0])) })}>Valider la réception</Button></>}>
        {receiving?.lines.map((l) => (
          <div key={l.productId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '6px 0' }}>
            <span>{l.productName}<div style={{ color: 'var(--text-muted)', fontSize: 12 }}>Reste à livrer : {l.quantity - l.receivedQuantity}</div></span>
            <input aria-label={`Reçu ${l.productName}`} type="number" min={0} className={formStyles.control} style={{ width: 90 }} value={qty[l.productId] ?? ''} onChange={(e) => setQty({ ...qty, [l.productId]: e.target.value })} />
          </div>))}
      </Modal>
      <Modal open={!!paying} title={paying ? `Payer ${paying.supplierName}` : ''} onClose={() => setPaying(null)} footer={<><Button variant="secondary" onClick={() => setPaying(null)}>Annuler</Button><Button disabled={pay.isPending} onClick={() => paying && pay.mutate({ id: paying.id, account })}>Confirmer le paiement</Button></>}>
        <FormField label="Payé depuis"><select className={formStyles.control} value={account} onChange={(e) => setAccount(e.target.value as '571' | '521')}><option value="521">Banque</option><option value="571">Caisse</option></select></FormField>
      </Modal>
    </>
  )
}
