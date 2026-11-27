import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Banknote } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataTable, type Column } from '@/components/data/DataTable'
import { Button } from '@/components/ui/Button'
import { RequirePermission } from '@/core/auth/RequirePermission'
import { useAuth } from '@/core/auth/AuthContext'
import type { Invoice } from '@/core/types'
import { formatDate, formatMoney } from '@/lib/format'
import { invoiceBalance } from '@/modules/billing/services/invoiceService'
import { PaymentModal } from '../components/PaymentModal'
import { SessionPanel } from '../components/SessionPanel'
import { cashierService } from '../services/cashierService'

export default function CashierPage() {
  const { can } = useAuth()
  const canCollect = can('cashier:manage')
  const [paying, setPaying] = useState<Invoice | null>(null)
  const session = useQuery({ queryKey: ['cash-session'], queryFn: cashierService.currentSession, enabled: canCollect })
  const unpaid = useQuery({ queryKey: ['invoices', 'unpaid'], queryFn: cashierService.listUnpaidInvoices })
  const hasSession = !!session.data

  const columns: Column<Invoice>[] = [
    { key: 'number', header: 'N° facture', sortValue: (i) => i.number },
    { key: 'issuedAt', header: 'Émise le', sortValue: (i) => i.issuedAt, render: (i) => formatDate(i.issuedAt) },
    { key: 'patientName', header: 'Patient', sortValue: (i) => i.patientName, render: (i) => <strong>{i.patientName}</strong> },
    { key: 'total', header: 'Total', align: 'right', render: (i) => formatMoney(i.total) },
    { key: 'balance', header: 'Reste à payer', align: 'right', sortValue: (i) => invoiceBalance(i), render: (i) => <strong>{formatMoney(invoiceBalance(i))}</strong> },
    {
      key: 'actions', header: '', align: 'right',
      render: (i) => (
        <RequirePermission permission="cashier:manage">
          <Button icon={<Banknote size={16} />} disabled={!hasSession} title={hasSession ? undefined : 'Ouvrez votre caisse pour encaisser'} onClick={() => setPaying(i)}>Encaisser</Button>
        </RequirePermission>
      ),
    },
  ]

  return (
    <>
      <PageHeader title="Caisse" description="Encaissement des factures et suivi de la session de caisse." />
      <RequirePermission permission="cashier:manage">
        <div style={{ marginBottom: 20 }}><SessionPanel session={session.data} loading={session.isLoading} /></div>
      </RequirePermission>
      <h2 style={{ fontSize: 15, margin: '0 0 10px' }}>Factures à encaisser</h2>
      <DataTable
        data={unpaid.data} columns={columns} rowKey={(i) => i.id}
        loading={unpaid.isLoading} error={unpaid.error} onRetry={() => unpaid.refetch()}
        searchText={(i) => `${i.number} ${i.patientName}`} searchPlaceholder="N° de facture, patient…"
        emptyTitle="Rien à encaisser" emptyHint="Toutes les factures émises sont réglées."
      />
      <PaymentModal invoice={paying} onClose={() => setPaying(null)} />
    </>
  )
}
