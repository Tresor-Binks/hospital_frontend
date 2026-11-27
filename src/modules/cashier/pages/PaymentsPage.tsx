import { useQuery } from '@tanstack/react-query'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataTable, type Column, type TableFilter } from '@/components/data/DataTable'
import type { Payment } from '@/core/types'
import { PAYMENT_METHODS as METHODS } from '../methods'
import { formatDateTime, formatMoney } from '@/lib/format'
import { cashierService } from '../services/cashierService'


const columns: Column<Payment>[] = [
  { key: 'paidAt', header: 'Date', sortValue: (p) => p.paidAt, render: (p) => formatDateTime(p.paidAt) },
  { key: 'invoiceNumber', header: 'Facture' },
  { key: 'patientName', header: 'Patient' },
  { key: 'amount', header: 'Montant', align: 'right', sortValue: (p) => p.amount, render: (p) => formatMoney(p.amount) },
  { key: 'method', header: 'Mode', render: (p) => METHODS[p.method] },
  { key: 'cashierName', header: 'Caissier' },
]

const filters: TableFilter<Payment>[] = [
  { key: 'method', label: 'Mode', options: Object.entries(METHODS).map(([value, label]) => ({ value, label })), matches: (p, v) => p.method === v },
]

export default function PaymentsPage() {
  const query = useQuery({ queryKey: ['payments'], queryFn: cashierService.listPayments })
  return (
    <>
      <PageHeader title="Paiements" description="Historique des encaissements." />
      <DataTable
        data={query.data} columns={columns} rowKey={(p) => p.id}
        loading={query.isLoading} error={query.error} onRetry={() => query.refetch()}
        searchText={(p) => `${p.invoiceNumber} ${p.cashierName}`} searchPlaceholder="N° de facture, caissier…" filters={filters}
      />
    </>
  )
}
