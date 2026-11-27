import { useQuery } from '@tanstack/react-query'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataTable, type Column, type TableFilter } from '@/components/data/DataTable'
import { StatusBadge, type StatusMap } from '@/components/ui/StatusBadge'
import type { StockMovement } from '@/core/types'
import { formatDateTime } from '@/lib/format'
import { pharmacyService } from '../services/pharmacyService'

const TYPES: StatusMap<StockMovement['type']> = {
  in: { label: 'Entrée', tone: 'success' },
  out: { label: 'Sortie', tone: 'info' },
  adjustment: { label: 'Ajustement', tone: 'warning' },
}

const columns: Column<StockMovement>[] = [
  { key: 'date', header: 'Date', sortValue: (m) => m.date, render: (m) => formatDateTime(m.date) },
  { key: 'productName', header: 'Produit', render: (m) => <strong>{m.productName}</strong> },
  { key: 'type', header: 'Type', render: (m) => <StatusBadge status={m.type} map={TYPES} /> },
  { key: 'quantity', header: 'Quantité', align: 'right', render: (m) => (m.quantity > 0 ? `+${m.quantity}` : m.quantity) },
  { key: 'reason', header: 'Motif' },
  { key: 'operatorName', header: 'Opérateur' },
]

const filters: TableFilter<StockMovement>[] = [
  { key: 'type', label: 'Type', options: Object.entries(TYPES).map(([value, t]) => ({ value, label: t.label })), matches: (m, v) => m.type === v },
]

export default function StockMovementsPage() {
  const query = useQuery({ queryKey: ['stock-movements'], queryFn: pharmacyService.listMovements })
  return (
    <>
      <PageHeader title="Mouvements de stock" description="Entrées, sorties et ajustements." />
      <DataTable
        data={query.data} columns={columns} rowKey={(m) => m.id}
        loading={query.isLoading} error={query.error} onRetry={() => query.refetch()}
        searchText={(m) => `${m.productName} ${m.reason}`} searchPlaceholder="Produit, motif…" filters={filters}
      />
    </>
  )
}
