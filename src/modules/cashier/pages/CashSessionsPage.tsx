import { useQuery } from '@tanstack/react-query'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataTable, type Column } from '@/components/data/DataTable'
import { Badge } from '@/components/ui/Badge'
import type { CashSession } from '@/core/types'
import { formatDateTime, formatMoney } from '@/lib/format'
import { cashierService } from '../services/cashierService'

const columns: Column<CashSession>[] = [
  { key: 'openedAt', header: 'Ouverture', sortValue: (s) => s.openedAt, render: (s) => formatDateTime(s.openedAt) },
  { key: 'closedAt', header: 'Clôture', render: (s) => (s.closedAt ? formatDateTime(s.closedAt) : '—') },
  { key: 'cashierName', header: 'Caissier' },
  { key: 'openingBalance', header: 'Fond de caisse', align: 'right', render: (s) => formatMoney(s.openingBalance) },
  { key: 'expectedBalance', header: 'Solde attendu', align: 'right', render: (s) => formatMoney(s.expectedBalance) },
  {
    key: 'gap', header: 'Écart', align: 'right',
    render: (s) => {
      if (s.closingBalance === undefined) return '—'
      const gap = s.closingBalance - s.expectedBalance
      return <Badge tone={gap === 0 ? 'success' : 'danger'}>{gap === 0 ? 'Aucun' : formatMoney(gap)}</Badge>
    },
  },
  { key: 'status', header: 'Statut', render: (s) => <Badge tone={s.status === 'open' ? 'warning' : 'neutral'}>{s.status === 'open' ? 'Ouverte' : 'Clôturée'}</Badge> },
]

export default function CashSessionsPage() {
  const query = useQuery({ queryKey: ['cash-sessions'], queryFn: cashierService.listSessions })
  return (
    <>
      <PageHeader title="Sessions de caisse" description="Ouvertures, clôtures et écarts de caisse." />
      <DataTable data={query.data} columns={columns} rowKey={(s) => s.id} loading={query.isLoading} error={query.error} onRetry={() => query.refetch()} />
    </>
  )
}
