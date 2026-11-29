import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataTable, type Column } from '@/components/data/DataTable'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Loader } from '@/components/feedback/Loader'
import { FormField, formStyles } from '@/components/forms/FormField'
import { RequirePermission } from '@/core/auth/RequirePermission'
import { useAction } from '@/core/api/useAction'
import { formatDateTime, formatMoney } from '@/lib/format'
import { NURSING_CARES } from '@/modules/exams/catalog'
import { nursingService, type UnderCare } from '../services/nursingService'

const n = (s: string) => { const v = Number.parseFloat(s.replace(',', '.')); return Number.isFinite(v) ? v : undefined }

function CareFile({ item, onClose }: { item: UnderCare; onClose: () => void }) {
  const records = useQuery({ queryKey: ['care-records', item.patientId], queryFn: () => nursingService.listRecords(item.patientId) })
  const [v, setV] = useState({ temp: '', bp: '', hr: '', kg: '' })
  const [care, setCare] = useState<string>(NURSING_CARES[0].label)
  const addVitals = useAction(nursingService.addVitals, { success: 'Constantes enregistrées', onSuccess: () => setV({ temp: '', bp: '', hr: '', kg: '' }) })
  const addCare = useAction(nursingService.addCare, { success: 'Soin enregistré (facturé à la sortie)' })
  return (
    <Modal open title={`Dossier de soins : ${item.patientName}`} onClose={onClose} footer={<Button variant="secondary" onClick={onClose}>Fermer</Button>}>
      <div style={{ display: 'grid', gap: 16 }}>
        <RequirePermission permission="nursing:manage">
          <div className={formStyles.form}>
            <strong>Constantes</strong>
            <div className={formStyles.grid2}>
              <FormField label="Température (°C)"><input aria-label="Température" className={formStyles.control} value={v.temp} onChange={(e) => setV({ ...v, temp: e.target.value })} /></FormField>
              <FormField label="Tension"><input aria-label="Tension" className={formStyles.control} value={v.bp} onChange={(e) => setV({ ...v, bp: e.target.value })} placeholder="12/8" /></FormField>
              <FormField label="Pouls (bpm)"><input aria-label="Pouls" className={formStyles.control} value={v.hr} onChange={(e) => setV({ ...v, hr: e.target.value })} /></FormField>
              <FormField label="Poids (kg)"><input aria-label="Poids" className={formStyles.control} value={v.kg} onChange={(e) => setV({ ...v, kg: e.target.value })} /></FormField>
            </div>
            <Button variant="secondary" disabled={addVitals.isPending} onClick={() => addVitals.mutate({ target: item.target, vitals: { temperatureC: n(v.temp), bloodPressure: v.bp.trim() || undefined, heartRate: n(v.hr), weightKg: n(v.kg) } })}>Enregistrer les constantes</Button>
            <strong>Soin réalisé</strong>
            <div style={{ display: 'flex', gap: 8 }}>
              <select aria-label="Soin" className={formStyles.control} value={care} onChange={(e) => setCare(e.target.value)}>{NURSING_CARES.map((c) => <option key={c.label} value={c.label}>{c.label} · {formatMoney(c.price)}</option>)}</select>
              <Button disabled={addCare.isPending} onClick={() => addCare.mutate({ target: item.target, careLabel: care })}>Ajouter</Button>
            </div>
          </div>
        </RequirePermission>
        <div>
          <strong>Historique</strong>
          {records.isLoading ? <Loader /> : (records.data ?? []).length === 0 ? <p style={{ color: 'var(--text-muted)' }}>Aucun enregistrement.</p> : (records.data ?? []).slice(0, 8).map((r) => (
            <div key={r.id} style={{ padding: '6px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
              <strong>{formatDateTime(r.recordedAt)}</strong> · {r.recordedBy}<br />
              {r.kind === 'vitals' ? [r.vitals?.temperatureC && `${r.vitals.temperatureC} °C`, r.vitals?.bloodPressure && `TA ${r.vitals.bloodPressure}`, r.vitals?.heartRate && `${r.vitals.heartRate} bpm`, r.vitals?.weightKg && `${r.vitals.weightKg} kg`].filter(Boolean).join(' · ') : <>Soin : {r.careLabel} {r.billed ? <Badge tone="neutral">Facturé</Badge> : <Badge tone="info">À facturer</Badge>}</>}
            </div>))}
        </div>
      </div>
    </Modal>
  )
}

export default function NursingPage() {
  const query = useQuery({ queryKey: ['under-care'], queryFn: nursingService.listUnderCare, refetchInterval: 20_000 })
  const [open, setOpen] = useState<UnderCare | null>(null)
  const columns: Column<UnderCare>[] = [
    { key: 'patientName', header: 'Patient', render: (i) => <strong>{i.patientName}</strong> }, { key: 'place', header: 'Lieu de prise en charge' },
    { key: 'since', header: 'Depuis', render: (i) => formatDateTime(i.since) },
    { key: 'actions', header: '', align: 'right', render: (i) => <Button variant="secondary" onClick={() => setOpen(i)}>Dossier de soins</Button> },
  ]
  return (
    <>
      <PageHeader title="Soins infirmiers" description="Patients hospitalisés ou aux urgences : constantes et soins. Les soins sont ajoutés à la facture de sortie." />
      <DataTable data={query.data} columns={columns} rowKey={(i) => i.key} loading={query.isLoading} error={query.error} onRetry={() => query.refetch()}
        searchText={(i) => `${i.patientName} ${i.place}`} searchPlaceholder="Patient, lieu…" emptyTitle="Aucun patient en soins" emptyHint="Aucun patient n’est actuellement hospitalisé ou aux urgences." />
      {open && <CareFile item={open} onClose={() => setOpen(null)} />}
    </>
  )
}
