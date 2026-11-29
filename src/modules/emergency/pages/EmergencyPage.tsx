import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Siren } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataTable, type Column } from '@/components/data/DataTable'
import { Badge, type BadgeTone } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { FormField, formStyles } from '@/components/forms/FormField'
import { PatientPicker } from '@/components/forms/PatientPicker'
import { RequirePermission } from '@/core/auth/RequirePermission'
import { useModules } from '@/core/modules/ModulesContext'
import { useAction } from '@/core/api/useAction'
import type { EmergencyCase, EmergencyOutcome, TriageLevel } from '@/core/types'
import { formatTime } from '@/lib/format'
import { useNewParam } from '@/lib/useNewParam'
import { WARDS } from '@/modules/exams/catalog'
import { emergencyService } from '../services/emergencyService'

const TRIAGE: Record<TriageLevel, { label: string; tone: BadgeTone }> = { 1: { label: '1 · Immédiat', tone: 'danger' }, 2: { label: '2 · Très urgent', tone: 'warning' }, 3: { label: '3 · Urgent', tone: 'info' }, 4: { label: '4 · Non urgent', tone: 'success' } }
const STATE = { waiting: 'En attente', inCare: 'En prise en charge', closed: 'Clôturé' } as const
const OUTCOME = { discharged: 'Retour à domicile', hospitalized: 'Hospitalisé', transferred: 'Transféré' } as const

export default function EmergencyPage() {
  const { isEnabled } = useModules()
  const [creating, setCreating] = useNewParam()
  const [closing, setClosing] = useState<EmergencyCase | null>(null)
  const query = useQuery({ queryKey: ['emergency'], queryFn: emergencyService.list, refetchInterval: 15_000 })
  const [f, setF] = useState({ patientId: '', triage: 3 as TriageLevel, complaint: '' })
  const [o, setO] = useState({ diagnosis: '', outcome: 'discharged' as EmergencyOutcome, ward: WARDS[0].name as string, reason: '', destination: '' })
  const register = useAction(emergencyService.register, { success: 'Patient enregistré aux urgences', onSuccess: () => { setCreating(false); setF({ patientId: '', triage: 3, complaint: '' }) } })
  const take = useAction(emergencyService.takeCharge, { success: 'Patient pris en charge' })
  const close = useAction(emergencyService.close, { success: (i) => `Dossier clôturé : facture ${i.number} envoyée à la caisse`, onSuccess: () => setClosing(null) })

  const columns: Column<EmergencyCase>[] = [
    { key: 'triage', header: 'Gravité', render: (c) => <Badge tone={TRIAGE[c.triage].tone}>{TRIAGE[c.triage].label}</Badge> },
    { key: 'patientName', header: 'Patient', render: (c) => <strong>{c.patientName}</strong> }, { key: 'complaint', header: 'Motif' },
    { key: 'arrivedAt', header: 'Arrivée', render: (c) => formatTime(c.arrivedAt) },
    { key: 'status', header: 'Statut', render: (c) => <>{STATE[c.status]}{c.outcome && ` · ${OUTCOME[c.outcome]}`}</> }, { key: 'assignedDoctor', header: 'Médecin', render: (c) => c.assignedDoctor ?? '—' },
    { key: 'actions', header: '', align: 'right', render: (c) => (<RequirePermission permission="emergency:decide">
      {c.status === 'waiting' && <Button disabled={take.isPending} onClick={() => take.mutate(c.id)}>Prendre en charge</Button>}
      {c.status === 'inCare' && <Button variant="secondary" onClick={() => setClosing(c)}>Orienter</Button>}</RequirePermission>) },
  ]

  return (
    <>
      <PageHeader title="Urgences" description="Liste triée par gravité puis par ordre d’arrivée. L’infirmier enregistre et trie, le médecin prend en charge et décide de l’orientation."
        actions={<RequirePermission permission="emergency:manage"><Button icon={<Siren size={16} />} onClick={() => setCreating(true)}>Nouvelle arrivée</Button></RequirePermission>} />
      <DataTable data={query.data} columns={columns} rowKey={(c) => c.id} loading={query.isLoading} error={query.error} onRetry={() => query.refetch()}
        searchText={(c) => `${c.patientName} ${c.complaint} ${c.number}`} searchPlaceholder="Patient, motif…" emptyTitle="Aucun patient aux urgences" />
      <Modal open={creating} title="Nouvelle arrivée aux urgences" onClose={() => setCreating(false)}
        footer={<><Button variant="secondary" onClick={() => setCreating(false)}>Annuler</Button><Button disabled={register.isPending} onClick={() => register.mutate(f)}>Enregistrer</Button></>}>
        <div className={formStyles.form}>
          <FormField label="Patient"><PatientPicker value={f.patientId} onChange={(id) => setF({ ...f, patientId: id })} /></FormField>
          <FormField label="Niveau de gravité (tri)"><select className={formStyles.control} value={f.triage} onChange={(e) => setF({ ...f, triage: Number(e.target.value) as TriageLevel })}>{([1, 2, 3, 4] as TriageLevel[]).map((t) => <option key={t} value={t}>{TRIAGE[t].label}</option>)}</select></FormField>
          <FormField label="Motif d’arrivée"><input className={formStyles.control} value={f.complaint} onChange={(e) => setF({ ...f, complaint: e.target.value })} /></FormField>
        </div>
      </Modal>
      <Modal open={!!closing} title={closing ? `Orienter ${closing.patientName}` : ''} onClose={() => setClosing(null)}
        footer={<><Button variant="secondary" onClick={() => setClosing(null)}>Annuler</Button><Button disabled={close.isPending} onClick={() => closing && close.mutate({ id: closing.id, ...o })}>Clôturer le dossier</Button></>}>
        <div className={formStyles.form}>
          <FormField label="Diagnostic"><input className={formStyles.control} value={o.diagnosis} onChange={(e) => setO({ ...o, diagnosis: e.target.value })} /></FormField>
          <FormField label="Orientation"><select className={formStyles.control} value={o.outcome} onChange={(e) => setO({ ...o, outcome: e.target.value as EmergencyOutcome })}>
            <option value="discharged">Retour à domicile</option>{isEnabled('hospitalization') && <option value="hospitalized">Hospitalisation</option>}<option value="transferred">Transfert vers un autre établissement</option></select></FormField>
          {o.outcome === 'hospitalized' && <div className={formStyles.grid2}><FormField label="Service"><select className={formStyles.control} value={o.ward} onChange={(e) => setO({ ...o, ward: e.target.value })}>{WARDS.map((w) => <option key={w.name}>{w.name}</option>)}</select></FormField>
            <FormField label="Motif d’hospitalisation"><input className={formStyles.control} value={o.reason} onChange={(e) => setO({ ...o, reason: e.target.value })} /></FormField></div>}
          {o.outcome === 'transferred' && <FormField label="Établissement de destination"><input className={formStyles.control} value={o.destination} onChange={(e) => setO({ ...o, destination: e.target.value })} /></FormField>}
        </div>
      </Modal>
    </>
  )
}
