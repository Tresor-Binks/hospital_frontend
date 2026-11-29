import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BedDouble } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataTable, type Column } from '@/components/data/DataTable'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Tabs } from '@/components/ui/Tabs'
import { StatusBadge, type StatusMap } from '@/components/ui/StatusBadge'
import { Loader } from '@/components/feedback/Loader'
import { FormField, formStyles } from '@/components/forms/FormField'
import { RequirePermission } from '@/core/auth/RequirePermission'
import { useAction } from '@/core/api/useAction'
import type { Stay, StayStatus } from '@/core/types'
import { formatDateTime } from '@/lib/format'
import { WARDS } from '@/modules/exams/catalog'
import { hospitalizationService } from '../services/hospitalizationService'
import styles from './hospitalization.module.css'

const STATUS: StatusMap<StayStatus> = { requested: { label: 'Lit demandé', tone: 'warning' }, active: { label: 'Hospitalisé', tone: 'info' }, discharged: { label: 'Sorti', tone: 'neutral' }, cancelled: { label: 'Annulé', tone: 'danger' } }
type View = 'beds' | 'requests' | 'stays'
const days = (iso?: string) => (iso ? Math.max(1, Math.ceil((Date.now() - new Date(iso).getTime()) / 86_400_000)) : 0)

export default function HospitalizationPage() {
  const [view, setView] = useState<View>('beds')
  const [installing, setInstalling] = useState<Stay | null>(null)
  const [bedId, setBedId] = useState('')
  const beds = useQuery({ queryKey: ['beds'], queryFn: hospitalizationService.listBeds })
  const stays = useQuery({ queryKey: ['stays'], queryFn: hospitalizationService.listStays })
  const install = useAction(hospitalizationService.install, { success: 'Patient installé', onSuccess: () => { setInstalling(null); setBedId('') } })
  const cancel = useAction(hospitalizationService.cancelRequest, { success: 'Demande annulée' })
  const order = useAction(hospitalizationService.orderDischarge, { success: 'Sortie ordonnée : l’équipe soignante peut la finaliser' })
  const discharge = useAction(hospitalizationService.discharge, { success: (i) => `Sortie effectuée : facture ${i.number} envoyée à la caisse` })

  const all = stays.data ?? []
  const requests = all.filter((s) => s.status === 'requested')
  const freeBeds = (beds.data ?? []).filter((b) => !b.stay && b.ward === installing?.ward)

  const columns: Column<Stay>[] = [
    { key: 'number', header: 'Séjour' }, { key: 'patientName', header: 'Patient', render: (s) => <strong>{s.patientName}</strong> },
    { key: 'ward', header: 'Service' }, { key: 'doctorName', header: 'Médecin' }, { key: 'reason', header: 'Motif' },
    { key: 'admittedAt', header: 'Admis le', render: (s) => (s.admittedAt ? formatDateTime(s.admittedAt) : '—') },
    { key: 'status', header: 'Statut', render: (s) => <><StatusBadge status={s.status} map={STATUS} /> {s.status === 'active' && s.dischargeOrderedBy && <Badge tone="success">Sortie ordonnée</Badge>}</> },
    { key: 'actions', header: '', align: 'right', render: (s) => (
      <span style={{ display: 'inline-flex', gap: 6 }}>
        {s.status === 'requested' && <><RequirePermission permission="hospitalization:manage"><Button onClick={() => setInstalling(s)}>Installer</Button></RequirePermission>
          <RequirePermission permission="hospitalization:order"><Button variant="secondary" onClick={() => cancel.mutate(s.id)}>Annuler</Button></RequirePermission></>}
        {s.status === 'active' && !s.dischargeOrderedBy && <RequirePermission permission="hospitalization:order"><Button variant="secondary" disabled={order.isPending} onClick={() => order.mutate(s.id)}>Ordonner la sortie</Button></RequirePermission>}
        {s.status === 'active' && s.dischargeOrderedBy && <RequirePermission permission="hospitalization:manage"><Button disabled={discharge.isPending} onClick={() => discharge.mutate(s.id)}>Effectuer la sortie</Button></RequirePermission>}
      </span>) },
  ]

  return (
    <>
      <PageHeader title="Hospitalisation" description="Lits, demandes d’hospitalisation et séjours. La sortie est ordonnée par le médecin puis effectuée par l’équipe soignante."
        actions={<Tabs value={view} onChange={setView} options={[{ value: 'beds', label: 'Lits' }, { value: 'requests', label: 'Demandes', count: requests.length }, { value: 'stays', label: 'Séjours' }]} />} />
      {view === 'beds' && (beds.isLoading ? <Loader /> : WARDS.map((w) => (
        <section key={w.name} className={styles.ward}>
          <h2 className={styles.wardTitle}><BedDouble size={16} /> {w.name} <span className={styles.muted}>· {w.dailyRate.toLocaleString('fr-FR')} FCFA / jour</span></h2>
          <div className={styles.beds}>
            {(beds.data ?? []).filter((b) => b.ward === w.name).map((b) => (
              <div key={b.id} className={`${styles.bed} ${b.stay ? styles.occupied : ''}`}>
                <strong>Lit {b.label}</strong>
                {b.stay ? <><div>{b.stay.patientName}</div><div className={styles.muted}>Jour {days(b.stay.admittedAt)} · {b.stay.doctorName}</div></> : <div className={styles.muted}>Libre</div>}
              </div>
            ))}
          </div>
        </section>)))}
      {view !== 'beds' && <DataTable data={view === 'requests' ? requests : all} columns={columns} rowKey={(s) => s.id} loading={stays.isLoading} error={stays.error} onRetry={() => stays.refetch()}
        searchText={(s) => `${s.number} ${s.patientName} ${s.ward}`} searchPlaceholder="Patient, service…" emptyTitle="Aucun séjour" emptyHint="Aucune demande ni séjour à afficher." />}
      <Modal open={!!installing} title={installing ? `Installer ${installing.patientName}` : ''} onClose={() => setInstalling(null)}
        footer={<><Button variant="secondary" onClick={() => setInstalling(null)}>Annuler</Button><Button disabled={!bedId || install.isPending} onClick={() => installing && install.mutate({ stayId: installing.id, bedId })}>Installer</Button></>}>
        <FormField label={`Lit disponible en ${installing?.ward ?? ''}`} error={freeBeds.length === 0 ? 'Aucun lit libre dans ce service' : undefined}>
          <select className={formStyles.control} value={bedId} onChange={(e) => setBedId(e.target.value)}><option value="">Choisir…</option>{freeBeds.map((b) => <option key={b.id} value={b.id}>Lit {b.label}</option>)}</select>
        </FormField>
      </Modal>
    </>
  )
}
