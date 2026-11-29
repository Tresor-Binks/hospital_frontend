import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataTable, type Column } from '@/components/data/DataTable'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Tabs } from '@/components/ui/Tabs'
import { formStyles } from '@/components/forms/FormField'
import { RequirePermission } from '@/core/auth/RequirePermission'
import { useAction } from '@/core/api/useAction'
import type { ExamKind } from '@/core/types'
import { formatDateTime } from '@/lib/format'
import { findTest } from './catalog'
import { examService, type ExamRow } from './examService'

type View = 'todo' | 'done' | 'all'
const STATE = { requested: 'À démarrer', inProgress: 'En cours', completed: 'Terminé' } as const

function StateBadge({ o }: { o: ExamRow }) {
  if (o.status === 'completed') return <Badge tone="success">Terminé</Badge>
  if (o.invoiceCancelled) return <Badge tone="danger">Facture annulée</Badge>
  if (!o.invoicePaid) return <Badge tone="warning">En attente de paiement</Badge>
  return <Badge tone={o.status === 'inProgress' ? 'info' : 'neutral'}>{STATE[o.status]}</Badge>
}

export function ExamOrdersPage({ kind }: { kind: ExamKind }) {
  const lab = kind === 'lab'
  const perm = lab ? 'laboratory:manage' : 'imaging:manage'
  const query = useQuery({ queryKey: ['exams', kind], queryFn: () => examService.list(kind), refetchInterval: 15_000 })
  const [view, setView] = useState<View>('todo')
  const [openId, setOpenId] = useState<string | null>(null)
  const [values, setValues] = useState<Record<string, string>>({})
  const [report, setReport] = useState('')
  const start = useAction(examService.start, { success: 'Examen démarré' })
  const complete = useAction(examService.complete, { success: 'Résultats validés', onSuccess: () => setOpenId(null) })

  const all = query.data ?? []
  const data = useMemo(() => all.filter((o) => view === 'all' || (view === 'done' ? o.status === 'completed' : o.status !== 'completed')), [all, view])
  const selected = all.find((o) => o.id === openId)

  const columns: Column<ExamRow>[] = [
    { key: 'number', header: 'N°', sortValue: (o) => o.number },
    { key: 'requestedAt', header: 'Demandé le', sortValue: (o) => o.requestedAt, render: (o) => formatDateTime(o.requestedAt) },
    { key: 'patientName', header: 'Patient', render: (o) => <strong>{o.patientName}</strong> },
    { key: 'doctorName', header: 'Prescripteur' },
    { key: 'items', header: lab ? 'Analyses' : 'Examens', render: (o) => o.items.map((i) => i.label).join(', ') },
    { key: 'state', header: 'État', render: (o) => <StateBadge o={o} /> },
  ]
  const open = (id: string) => { setOpenId(id); setValues({}); setReport('') }

  return (
    <>
      <PageHeader title={lab ? 'Laboratoire' : 'Imagerie'} description="Les examens ne peuvent être réalisés qu’une fois la facture réglée à la caisse. Cliquez sur une demande pour la traiter." />
      <DataTable data={data} columns={columns} rowKey={(o) => o.id} loading={query.isLoading} error={query.error} onRetry={() => query.refetch()}
        searchText={(o) => `${o.number} ${o.patientName} ${o.doctorName}`} searchPlaceholder="N°, patient, prescripteur…" onRowClick={(o) => open(o.id)}
        emptyTitle="Aucune demande" emptyHint="Aucun examen dans cette catégorie."
        toolbar={<Tabs value={view} onChange={setView} options={[{ value: 'todo', label: 'À traiter', count: all.filter((o) => o.status !== 'completed').length }, { value: 'done', label: 'Terminés', count: all.filter((o) => o.status === 'completed').length }, { value: 'all', label: 'Tous' }]} />} />
      <Modal open={!!selected} title={selected ? `${selected.number} · ${selected.patientName}` : ''} onClose={() => setOpenId(null)}
        footer={selected && <>
          <Button variant="secondary" onClick={() => setOpenId(null)}>Fermer</Button>
          <RequirePermission permission={perm}>
            {selected.status === 'requested' && <Button disabled={!selected.invoicePaid || start.isPending} onClick={() => start.mutate(selected.id)}>{lab ? 'Démarrer le prélèvement' : 'Démarrer l’examen'}</Button>}
            {selected.status === 'inProgress' && <Button disabled={complete.isPending} onClick={() => complete.mutate({ id: selected.id, results: values, report })}>{lab ? 'Valider les résultats' : 'Valider le compte rendu'}</Button>}
          </RequirePermission></>}>
        {selected && (
          <div style={{ display: 'grid', gap: 12 }}>
            <div><StateBadge o={selected} /> <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>Prescrit par {selected.doctorName}</span></div>
            {selected.status === 'requested' && !selected.invoicePaid && <p style={{ color: 'var(--warning)' }}>{selected.invoiceCancelled ? 'La facture a été annulée.' : 'En attente du paiement à la caisse.'}</p>}
            <table><tbody>
              {selected.items.map((i) => {
                const test = findTest(i.code)
                const editable = selected.status === 'inProgress' && lab
                return (
                  <tr key={i.code}>
                    <td style={{ padding: '6px 0' }}><strong>{i.label}</strong>{i.reference && <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>Référence : {i.reference} {i.unit}</div>}</td>
                    <td style={{ textAlign: 'right' }}>
                      {editable && (test?.qualitative
                        ? <select aria-label={i.label} className={formStyles.control} style={{ width: 130 }} value={values[i.code] ?? ''} onChange={(e) => setValues({ ...values, [i.code]: e.target.value })}><option value="">—</option><option>Négatif</option><option>Positif</option></select>
                        : <input aria-label={i.label} className={formStyles.control} style={{ width: 110 }} value={values[i.code] ?? ''} onChange={(e) => setValues({ ...values, [i.code]: e.target.value })} placeholder={i.unit} />)}
                      {i.result && <><strong>{i.result.replace('.', ',')} {i.unit}</strong> {i.abnormal && <Badge tone="danger">Anormal</Badge>}</>}
                    </td>
                  </tr>
                )
              })}
            </tbody></table>
            {!lab && selected.status === 'inProgress' && <textarea aria-label="Compte rendu" className={`${formStyles.control} ${formStyles.textarea}`} placeholder="Compte rendu et conclusion…" value={report} onChange={(e) => setReport(e.target.value)} />}
            {!lab && selected.report && <div><strong>Compte rendu</strong><p>{selected.report}</p></div>}
            {selected.completedAt && <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Validé le {formatDateTime(selected.completedAt)} par {selected.performedBy}.</p>}
          </div>
        )}
      </Modal>
    </>
  )
}
