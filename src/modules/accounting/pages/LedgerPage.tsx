import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ArrowDownCircle, ArrowUpCircle, Download, FilePlus2 } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataTable, type Column, type TableFilter } from '@/components/data/DataTable'
import { StatCard } from '@/components/data/StatCard'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { formStyles } from '@/components/forms/FormField'
import { RequirePermission } from '@/core/auth/RequirePermission'
import { useAction } from '@/core/api/useAction'
import type { LedgerEntry } from '@/core/types'
import { downloadCsv } from '@/lib/download'
import { formatDate, formatMoney } from '@/lib/format'
import { useNewParam } from '@/lib/useNewParam'
import { JournalEntryForm } from '../components/JournalEntryForm'
import { ledgerService } from '../services/ledgerService'

const SOURCE = { journal: 'Journal', payment: 'Encaissement', manual: 'Saisie manuelle' } as const

const columns: Column<LedgerEntry>[] = [
  { key: 'date', header: 'Date', sortValue: (e) => e.date, render: (e) => formatDate(e.date) },
  { key: 'accountCode', header: 'Compte', sortValue: (e) => e.accountCode, render: (e) => `${e.accountCode} · ${e.accountLabel}` },
  { key: 'description', header: 'Libellé' },
  { key: 'source', header: 'Origine', render: (e) => <Badge tone={e.source === 'manual' ? 'info' : 'neutral'}>{SOURCE[e.source]}</Badge> },
  { key: 'debit', header: 'Débit', align: 'right', render: (e) => (e.debit ? formatMoney(e.debit) : '') },
  { key: 'credit', header: 'Crédit', align: 'right', render: (e) => (e.credit ? formatMoney(e.credit) : '') },
]
const filters: TableFilter<LedgerEntry>[] = [
  { key: 'source', label: 'Origine', options: Object.entries(SOURCE).map(([value, label]) => ({ value, label })), matches: (e, v) => e.source === v },
]

export default function LedgerPage() {
  const query = useQuery({ queryKey: ['ledger'], queryFn: ledgerService.list })
  const [creating, setCreating] = useNewParam()
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const create = useAction(ledgerService.createEntry, { success: 'Écriture enregistrée', onSuccess: () => setCreating(false) })

  const entries = useMemo(() => (query.data ?? []).filter((e) => {
    const day = e.date.slice(0, 10)
    return (!from || day >= from) && (!to || day <= to)
  }), [query.data, from, to])
  const totalDebit = entries.reduce((s, e) => s + e.debit, 0)
  const totalCredit = entries.reduce((s, e) => s + e.credit, 0)

  const exportCsv = () => downloadCsv(`journal-${new Date().toISOString().slice(0, 10)}.csv`, [
    ['Date', 'Compte', 'Libellé du compte', 'Libellé', 'Origine', 'Débit', 'Crédit'],
    ...entries.map((e) => [formatDate(e.date), e.accountCode, e.accountLabel, e.description, SOURCE[e.source], e.debit, e.credit]),
  ])

  return (
    <>
      <PageHeader
        title="Comptabilité" description="Journal des écritures. Les encaissements de la caisse y sont inscrits automatiquement."
        actions={<>
          <Button variant="secondary" icon={<Download size={16} />} disabled={entries.length === 0} onClick={exportCsv}>Exporter (CSV)</Button>
          <RequirePermission permission="accounting:manage"><Button icon={<FilePlus2 size={16} />} onClick={() => setCreating(true)}>Nouvelle écriture</Button></RequirePermission>
        </>}
      />
      {!query.isLoading && !query.error && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16, marginBottom: 20 }}>
          <StatCard label="Total débit" value={formatMoney(totalDebit)} icon={ArrowUpCircle} />
          <StatCard label="Total crédit" value={formatMoney(totalCredit)} icon={ArrowDownCircle} hint={totalDebit === totalCredit ? 'Journal équilibré' : 'Journal déséquilibré'} />
        </div>
      )}
      <DataTable
        data={entries} columns={columns} rowKey={(e) => e.id} pageSize={10}
        loading={query.isLoading} error={query.error} onRetry={() => query.refetch()}
        searchText={(e) => `${e.accountCode} ${e.accountLabel} ${e.description}`} searchPlaceholder="Compte, libellé…" filters={filters}
        toolbar={<div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <input type="date" aria-label="Du" className={formStyles.control} style={{ width: 150 }} value={from} onChange={(e) => setFrom(e.target.value)} />
          <span>→</span>
          <input type="date" aria-label="Au" className={formStyles.control} style={{ width: 150 }} value={to} onChange={(e) => setTo(e.target.value)} />
        </div>}
      />
      <Modal open={creating} title="Nouvelle écriture comptable" onClose={() => setCreating(false)}>
        <JournalEntryForm busy={create.isPending} onCancel={() => setCreating(false)} onSubmit={(v) => create.mutate(v)} />
      </Modal>
    </>
  )
}
