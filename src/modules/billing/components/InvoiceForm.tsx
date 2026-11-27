import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { FormField, formStyles } from '@/components/forms/FormField'
import { PatientPicker } from '@/components/forms/PatientPicker'
import type { InvoiceLine } from '@/core/types'
import { formatMoney } from '@/lib/format'
import type { NewInvoiceInput } from '../services/invoiceService'

interface Row { label: string; quantity: string; unitPrice: string }
const emptyRow = (): Row => ({ label: '', quantity: '1', unitPrice: '' })

/** Facture manuelle (prestation hors consultation). */
export function InvoiceForm({ onSubmit, onCancel, busy }: { onSubmit: (v: NewInvoiceInput) => void; onCancel: () => void; busy?: boolean }) {
  const [patientId, setPatientId] = useState('')
  const [rows, setRows] = useState<Row[]>([emptyRow()])
  const [submitted, setSubmitted] = useState(false)

  const lines: InvoiceLine[] = rows.map((r) => ({ label: r.label.trim(), quantity: Number(r.quantity), unitPrice: Number(r.unitPrice) }))
  const valid = lines.filter((l) => l.label && l.quantity > 0 && l.unitPrice >= 0)
  const total = valid.reduce((s, l) => s + l.quantity * l.unitPrice, 0)
  const set = (i: number, patch: Partial<Row>) => setRows(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)))
  const error = submitted && (!patientId ? 'Sélectionnez un patient' : valid.length === 0 || total <= 0 ? 'Ajoutez au moins une ligne valide' : undefined)

  return (
    <form className={formStyles.form} noValidate onSubmit={(e) => { e.preventDefault(); setSubmitted(true); if (patientId && valid.length > 0 && total > 0) onSubmit({ patientId, lines: valid }) }}>
      <FormField label="Patient" error={submitted && !patientId ? 'Sélectionnez un patient' : undefined}>
        <PatientPicker value={patientId} onChange={setPatientId} invalid={submitted && !patientId} />
      </FormField>
      <div style={{ display: 'grid', gap: 8 }}>
        <span className={formStyles.hint}>Lignes de la facture</span>
        {rows.map((r, i) => (
          <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 70px 110px 36px', gap: 8 }}>
            <input className={formStyles.control} placeholder="Désignation" aria-label="Désignation" value={r.label} onChange={(e) => set(i, { label: e.target.value })} />
            <input className={formStyles.control} type="number" min={1} aria-label="Quantité" value={r.quantity} onChange={(e) => set(i, { quantity: e.target.value })} />
            <input className={formStyles.control} type="number" min={0} placeholder="Prix" aria-label="Prix unitaire" value={r.unitPrice} onChange={(e) => set(i, { unitPrice: e.target.value })} />
            <Button variant="ghost" iconOnly aria-label="Supprimer la ligne" disabled={rows.length === 1} onClick={() => setRows(rows.filter((_, idx) => idx !== i))} icon={<Trash2 size={16} />} />
          </div>
        ))}
        <Button variant="secondary" icon={<Plus size={16} />} onClick={() => setRows([...rows, emptyRow()])}>Ajouter une ligne</Button>
      </div>
      {error && <span role="alert" style={{ color: 'var(--danger)', fontSize: 12 }}>{error}</span>}
      <div style={{ textAlign: 'right', fontWeight: 700 }}>Total : {formatMoney(total)}</div>
      <div className={formStyles.footer}>
        <Button variant="secondary" onClick={onCancel}>Annuler</Button>
        <Button type="submit" disabled={busy}>Émettre la facture</Button>
      </div>
    </form>
  )
}
