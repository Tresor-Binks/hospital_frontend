import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, CheckCircle2, Save } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Loader } from '@/components/feedback/Loader'
import { ErrorState } from '@/components/feedback/ErrorState'
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { FormField, formStyles } from '@/components/forms/FormField'
import { useAction } from '@/core/api/useAction'
import type { Consultation, PrescriptionLine } from '@/core/types'
import { computeAge, formatDateTime, formatMoney } from '@/lib/format'
import { appointmentService } from '@/modules/appointments/services/appointmentService'
import { invoiceService } from '@/modules/billing/services/invoiceService'
import { patientService } from '@/modules/patients/services/patientService'
import { pharmacyService } from '@/modules/pharmacy/services/pharmacyService'
import { ACT_CATALOG } from '../catalog'
import { useModules } from '@/core/modules/ModulesContext'
import { LAB_CATALOG, IMAGING_CATALOG, WARDS } from '@/modules/exams/catalog'
import { examService } from '@/modules/exams/examService'
import { PrescriptionEditor } from '../components/PrescriptionEditor'
import { buildInvoiceLines, consultationService, type ConsultationDraft } from '../services/consultationService'
import { CONSULTATION_STATUS } from './ConsultationsPage'
import styles from './consultations.module.css'

const text = (n?: number) => (n === undefined ? '' : String(n))
const num = (s: string) => { const n = Number.parseFloat(s.replace(',', '.')); return Number.isFinite(n) ? n : undefined }

function Workspace({ consultation: c }: { consultation: Consultation }) {
  const navigate = useNavigate()
  const readOnly = c.status !== 'inProgress'
  const [reason, setReason] = useState(c.reason)
  const [vit, setVit] = useState({ weight: text(c.vitals?.weightKg), temp: text(c.vitals?.temperatureC), bp: c.vitals?.bloodPressure ?? '', hr: text(c.vitals?.heartRate) })
  const [notes, setNotes] = useState(c.notes ?? '')
  const [diagnosis, setDiagnosis] = useState(c.diagnosis ?? '')
  const [acts, setActs] = useState<string[]>((c.acts ?? []).map((a) => a.label))
  const [rx, setRx] = useState<PrescriptionLine[]>(c.prescriptionDraft ?? [])
  const [exams, setExams] = useState<string[]>((c.examRequests ?? []).map((e) => e.code))
  const [hosp, setHosp] = useState({ on: !!c.hospitalizationRequest, ward: c.hospitalizationRequest?.ward ?? WARDS[0].name, reason: c.hospitalizationRequest?.reason ?? '' })
  const { isEnabled } = useModules()
  const [followUp, setFollowUp] = useState(false)
  const [showErrors, setShowErrors] = useState(false)
  const [confirming, setConfirming] = useState(false)

  const patients = useQuery({ queryKey: ['patients'], queryFn: patientService.list })
  const appointments = useQuery({ queryKey: ['appointments'], queryFn: appointmentService.list })
  const history = useQuery({ queryKey: ['consultation-history', c.patientId, c.id], queryFn: () => consultationService.historyOf(c.patientId, c.id) })
  const invoices = useQuery({ queryKey: ['invoices'], queryFn: invoiceService.list, enabled: readOnly && !!c.invoiceId })
  const prescriptions = useQuery({ queryKey: ['prescriptions'], queryFn: pharmacyService.listPrescriptions, enabled: readOnly && !!c.prescriptionId })

  const recentExams = useQuery({ queryKey: ['exams', 'patient', c.patientId], queryFn: () => examService.listCompletedForPatient(c.patientId) })
  const patient = patients.data?.find((p) => p.id === c.patientId)
  const service = appointments.data?.find((a) => a.id === c.appointmentId)?.service ?? 'Médecine générale'
  const shownRx = readOnly && rx.length === 0 ? prescriptions.data?.find((p) => p.id === c.prescriptionId)?.lines ?? [] : rx

  const draft = (): ConsultationDraft => ({
    reason: reason.trim(),
    vitals: { weightKg: num(vit.weight), temperatureC: num(vit.temp), bloodPressure: vit.bp.trim() || undefined, heartRate: num(vit.hr) },
    notes: notes.trim(), diagnosis: diagnosis.trim(), acts: ACT_CATALOG.filter((a) => acts.includes(a.label)), prescriptionDraft: isEnabled('pharmacy') ? rx : [],
    examRequests: [
      ...(isEnabled('laboratory') ? LAB_CATALOG.filter((t) => exams.includes(t.code)).map((t) => ({ kind: 'lab' as const, code: t.code, label: t.label, price: t.price })) : []),
      ...(isEnabled('imaging') ? IMAGING_CATALOG.filter((t) => exams.includes(t.code)).map((t) => ({ kind: 'imaging' as const, code: t.code, label: t.label, price: t.price })) : []),
    ],
    hospitalizationRequest: isEnabled('hospitalization') && hosp.on ? { ward: hosp.ward, reason: hosp.reason.trim() } : undefined,
  })
  const lines = buildInvoiceLines({ ...c, ...draft() }, service)
  const total = lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0)

  const save = useAction(consultationService.saveDraft, { success: 'Brouillon enregistré' })
  const complete = useAction(consultationService.complete, {
    success: (r) => `Consultation terminée : facture ${r.invoice.number} envoyée à la caisse`,
    onSuccess: () => navigate('/consultations'),
  })

  const askComplete = () => {
    setShowErrors(true)
    if (!diagnosis.trim() || !reason.trim() || (isEnabled('hospitalization') && hosp.on && !hosp.reason.trim())) return
    setConfirming(true)
  }
  const field = (label: string, value: string, set: (v: string) => void, extra: { error?: string; placeholder?: string } = {}) => (
    <FormField label={label} error={extra.error}>
      <input className={formStyles.control} value={value} onChange={(e) => set(e.target.value)} disabled={readOnly} placeholder={extra.placeholder} aria-invalid={!!extra.error} />
    </FormField>
  )

  return (
    <>
      <PageHeader
        title={`Consultation : ${c.patientName}`}
        description={`${c.doctorName} · ${formatDateTime(c.date)}`}
        actions={<><StatusBadge status={c.status} map={CONSULTATION_STATUS} /><Link to="/consultations"><Button variant="secondary" icon={<ArrowLeft size={16} />}>Retour</Button></Link></>}
      />
      <div className={styles.layout}>
        <div className={styles.main}>
          <Card title="Motif et constantes">
            <div style={{ display: 'grid', gap: 14 }}>
              {field('Motif de la consultation', reason, setReason, { error: showErrors && !reason.trim() ? 'Le motif est obligatoire' : undefined })}
              <div className={styles.grid4}>
                {field('Poids (kg)', vit.weight, (v) => setVit({ ...vit, weight: v }))}
                {field('Température (°C)', vit.temp, (v) => setVit({ ...vit, temp: v }))}
                {field('Tension', vit.bp, (v) => setVit({ ...vit, bp: v }), { placeholder: '12/8' })}
                {field('Pouls (bpm)', vit.hr, (v) => setVit({ ...vit, hr: v }))}
              </div>
            </div>
          </Card>
          <Card title="Examen et diagnostic">
            <div style={{ display: 'grid', gap: 14 }}>
              <FormField label="Notes cliniques">
                <textarea className={`${formStyles.control} ${formStyles.textarea}`} value={notes} onChange={(e) => setNotes(e.target.value)} disabled={readOnly} />
              </FormField>
              {field('Diagnostic', diagnosis, setDiagnosis, { error: showErrors && !diagnosis.trim() ? 'Le diagnostic est obligatoire pour terminer' : undefined })}
            </div>
          </Card>
          {isEnabled('pharmacy') && (
            <Card title="Ordonnance">
              <PrescriptionEditor lines={shownRx} onChange={setRx} readOnly={readOnly} />
            </Card>
          )}
          {(isEnabled('laboratory') || isEnabled('imaging')) && (
            <Card title="Examens complémentaires">
              {([['laboratory', 'Laboratoire', LAB_CATALOG], ['imaging', 'Imagerie', IMAGING_CATALOG]] as const).filter(([m]) => isEnabled(m)).map(([m, title, catalog]) => (
                <div key={m} style={{ marginBottom: 10 }}>
                  <div className={styles.muted} style={{ marginBottom: 6 }}>{title}</div>
                  <div className={styles.acts}>
                    {catalog.map((t) => { const on = exams.includes(t.code); return (
                      <label key={t.code} className={`${styles.act} ${on ? styles.actOn : ''}`}>
                        <input type="checkbox" checked={on} disabled={readOnly} onChange={() => setExams(on ? exams.filter((x) => x !== t.code) : [...exams, t.code])} />
                        {t.label} · {formatMoney(t.price)}
                      </label>) })}
                  </div>
                </div>
              ))}
            </Card>
          )}
          {isEnabled('hospitalization') && (
            <Card title="Hospitalisation">
              <label className={styles.checkRow}><input type="checkbox" checked={hosp.on} disabled={readOnly} onChange={(e) => setHosp({ ...hosp, on: e.target.checked })} /> Demander l’hospitalisation du patient</label>
              {hosp.on && (
                <div className={formStyles.grid2} style={{ marginTop: 12 }}>
                  <FormField label="Service"><select className={formStyles.control} disabled={readOnly} value={hosp.ward} onChange={(e) => setHosp({ ...hosp, ward: e.target.value })}>{WARDS.map((w) => <option key={w.name}>{w.name}</option>)}</select></FormField>
                  <FormField label="Motif" error={showErrors && !hosp.reason.trim() ? 'Obligatoire' : undefined}><input className={formStyles.control} disabled={readOnly} value={hosp.reason} onChange={(e) => setHosp({ ...hosp, reason: e.target.value })} /></FormField>
                </div>
              )}
            </Card>
          )}
          <Card title="Actes réalisés pendant la consultation">
            <div className={styles.acts}>
              {ACT_CATALOG.map((a) => {
                const on = acts.includes(a.label)
                return (
                  <label key={a.label} className={`${styles.act} ${on ? styles.actOn : ''}`}>
                    <input type="checkbox" checked={on} disabled={readOnly} onChange={() => setActs(on ? acts.filter((x) => x !== a.label) : [...acts, a.label])} />
                    {a.label} · {formatMoney(a.price)}
                  </label>
                )
              })}
            </div>
          </Card>
        </div>

        <aside className={styles.side}>
          <Card title="Patient">
            <div className={styles.patientName}>{c.patientName}</div>
            {patient && (
              <dl className={styles.kv}>
                <dt>Dossier</dt><dd>{patient.recordNumber}</dd>
                <dt>Âge</dt><dd>{computeAge(patient.birthDate)} ans</dd>
                <dt>Sexe</dt><dd>{patient.gender === 'F' ? 'Féminin' : 'Masculin'}</dd>
                <dt>Groupe sanguin</dt><dd>{patient.bloodGroup ?? '—'}</dd>
                <dt>Assurance</dt><dd>{patient.insurer ?? '—'}</dd>
              </dl>
            )}
          </Card>
          <Card title="Consultations précédentes">
            {history.isLoading ? <Loader /> : (history.data ?? []).length === 0 ? <p className={styles.muted}>Aucun antécédent enregistré.</p> : (
              (history.data ?? []).map((h) => (
                <div key={h.id} className={styles.historyItem}><strong>{formatDateTime(h.date)}</strong><div>{h.diagnosis ?? h.reason}</div><div className={styles.muted}>{h.doctorName}</div></div>
              ))
            )}
          </Card>
          {(recentExams.data ?? []).length > 0 && (
            <Card title="Derniers résultats d’examens">
              {(recentExams.data ?? []).slice(0, 4).map((o) => (
                <div key={o.id} className={styles.historyItem}>
                  <strong>{o.items.map((i) => i.label).join(', ')}</strong>
                  {o.items.filter((i) => i.result).map((i) => <div key={i.code}>{i.label} : {i.result?.replace('.', ',')} {i.unit} {i.abnormal && <Badge tone="danger">Anormal</Badge>}</div>)}
                  {o.report && <div className={styles.muted}>{o.report}</div>}
                </div>
              ))}
            </Card>
          )}
          <Card title="Facturation">
            {lines.map((l) => <div key={l.label} className={styles.summaryRow}><span>{l.label}{l.quantity > 1 ? ` × ${l.quantity}` : ''}</span><span>{formatMoney(l.quantity * l.unitPrice)}</span></div>)}
            <div className={`${styles.summaryRow} ${styles.summaryTotal}`}><span>Total</span><span>{formatMoney(total)}</span></div>
            {readOnly && c.invoiceId && <p className={styles.muted} style={{ marginTop: 8 }}>Facture {invoices.data?.find((i) => i.id === c.invoiceId)?.number ?? '…'}</p>}
          </Card>
          {!readOnly && (
            <div className={styles.actions}>
              <label className={styles.checkRow}><input type="checkbox" checked={followUp} onChange={(e) => setFollowUp(e.target.checked)} /> Suivi à prévoir</label>
              <Button variant="secondary" icon={<Save size={16} />} disabled={save.isPending} onClick={() => save.mutate({ id: c.id, draft: draft() })}>Enregistrer le brouillon</Button>
              <Button icon={<CheckCircle2 size={16} />} onClick={askComplete}>Terminer la consultation</Button>
            </div>
          )}
          {readOnly && <Badge tone="neutral">Consultation terminée : lecture seule</Badge>}
        </aside>
      </div>
      <ConfirmDialog
        open={confirming} title="Terminer la consultation"
        message={`Une facture de ${formatMoney(total)} sera envoyée à la caisse${rx.length && isEnabled('pharmacy') ? ', l’ordonnance à la pharmacie' : ''}${exams.length ? ' et les examens aux services concernés' : ''} (exécution après paiement). Cette action est définitive.`}
        confirmLabel="Terminer" busy={complete.isPending}
        onConfirm={() => complete.mutate({ id: c.id, draft: draft(), followUp }, { onSettled: () => setConfirming(false) })}
        onCancel={() => setConfirming(false)}
      />
    </>
  )
}

export default function ConsultationWorkspacePage() {
  const { id = '' } = useParams()
  const query = useQuery({ queryKey: ['consultation', id], queryFn: () => consultationService.get(id) })
  if (query.isLoading) return <Loader />
  if (query.error || !query.data) return <ErrorState message={query.error instanceof Error ? query.error.message : undefined} onRetry={() => query.refetch()} />
  return <Workspace key={query.data.id} consultation={query.data} />
}
