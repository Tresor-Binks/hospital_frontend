import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ClipboardCheck, Play } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataTable, type Column } from '@/components/data/DataTable'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { RequirePermission } from '@/core/auth/RequirePermission'
import { useAction } from '@/core/api/useAction'
import type { Inventory } from '@/core/types'
import { formatDateTime } from '@/lib/format'
import { stockService } from '../services/stockService'

function CountSheet({ inventory, onClose }: { inventory: Inventory; onClose: () => void }) {
  const open = inventory.status === 'open'
  const [counts, setCounts] = useState<Record<string, string>>(() => Object.fromEntries(inventory.lines.map((l) => [l.productId, l.countedQuantity === undefined ? '' : String(l.countedQuantity)])))
  useEffect(() => setCounts(Object.fromEntries(inventory.lines.map((l) => [l.productId, l.countedQuantity === undefined ? '' : String(l.countedQuantity)]))), [inventory])
  const parsed = () => Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, v === '' ? undefined : Number(v)]))
  const save = useAction(stockService.saveCounts, { success: 'Comptage enregistré' })
  const validate = useAction(async () => { await stockService.saveCounts({ id: inventory.id, counts: parsed() }); return stockService.validateInventory(inventory.id) }, { success: (r) => `Inventaire validé : ${r.adjustments} ajustement(s) de stock`, onSuccess: onClose })
  return (
    <Modal open title={`Inventaire ${inventory.number}`} onClose={onClose}
      footer={open ? <><Button variant="secondary" disabled={save.isPending} onClick={() => save.mutate({ id: inventory.id, counts: parsed() })}>Enregistrer</Button>
        <RequirePermission permission="stocks:manage"><Button disabled={validate.isPending} onClick={() => validate.mutate(undefined)}>Valider l’inventaire</Button></RequirePermission></> : <Button variant="secondary" onClick={onClose}>Fermer</Button>}>
      <table style={{ width: '100%' }}>
        <thead><tr><th style={{ textAlign: 'left' }}>Produit</th><th>Théorique</th><th>Compté</th><th>Écart</th></tr></thead>
        <tbody>
          {inventory.lines.map((l) => {
            const counted = open ? (counts[l.productId] === '' ? undefined : Number(counts[l.productId])) : l.countedQuantity
            const gap = counted === undefined ? undefined : counted - l.systemQuantity
            return (
              <tr key={l.productId}>
                <td style={{ padding: '6px 0' }}>{l.productName}</td><td style={{ textAlign: 'center' }}>{l.systemQuantity}</td>
                <td style={{ textAlign: 'center' }}>{open ? <input aria-label={`Compté ${l.productName}`} type="number" min={0} style={{ width: 80, height: 30 }} value={counts[l.productId] ?? ''} onChange={(e) => setCounts({ ...counts, [l.productId]: e.target.value })} /> : counted}</td>
                <td style={{ textAlign: 'center' }}>{gap === undefined ? '—' : gap === 0 ? '0' : <Badge tone="danger">{gap > 0 ? `+${gap}` : gap}</Badge>}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </Modal>
  )
}

export default function InventoriesPage() {
  const query = useQuery({ queryKey: ['inventories'], queryFn: stockService.listInventories })
  const [openId, setOpenId] = useState<string | null>(null)
  const start = useAction(stockService.startInventory, { success: 'Inventaire ouvert : les mouvements de stock sont suspendus', onSuccess: (i) => setOpenId(i.id) })
  const selected = query.data?.find((i) => i.id === openId)
  const columns: Column<Inventory>[] = [
    { key: 'number', header: 'Inventaire' }, { key: 'startedAt', header: 'Ouvert le', render: (i) => formatDateTime(i.startedAt) }, { key: 'startedBy', header: 'Par' },
    { key: 'status', header: 'Statut', render: (i) => <Badge tone={i.status === 'open' ? 'warning' : 'success'}>{i.status === 'open' ? 'En cours' : 'Validé'}</Badge> },
    { key: 'gaps', header: 'Écarts', render: (i) => i.lines.filter((l) => l.countedQuantity !== undefined && l.countedQuantity !== l.systemQuantity).length },
    { key: 'actions', header: '', align: 'right', render: (i) => <Button variant="secondary" icon={<ClipboardCheck size={15} />} onClick={() => setOpenId(i.id)}>{i.status === 'open' ? 'Compter' : 'Consulter'}</Button> },
  ]
  return (
    <>
      <PageHeader title="Inventaires" description="Pendant un inventaire ouvert, les mouvements de stock (dispensation, réception) sont suspendus."
        actions={<RequirePermission permission="stocks:manage"><Button icon={<Play size={16} />} disabled={start.isPending || query.data?.some((i) => i.status === 'open')} onClick={() => start.mutate(undefined)}>Démarrer un inventaire</Button></RequirePermission>} />
      <DataTable data={query.data} columns={columns} rowKey={(i) => i.id} loading={query.isLoading} error={query.error} onRetry={() => query.refetch()} />
      {selected && <CountSheet key={selected.id + selected.status} inventory={selected} onClose={() => setOpenId(null)} />}
    </>
  )
}
