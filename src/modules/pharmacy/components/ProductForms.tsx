import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { FormField, formStyles } from '@/components/forms/FormField'
import type { Product } from '@/core/types'
import type { NewProductInput, StockEntryInput } from '../services/pharmacyService'

const CATEGORIES = ['Antalgique', 'Antibiotique', 'Antipaludique', 'Antidiabétique', 'Cardiologie', 'Perfusion', 'Consommable']

export function NewProductForm({ onSubmit, onCancel, busy }: { onSubmit: (v: NewProductInput) => void; onCancel: () => void; busy?: boolean }) {
  const [v, setV] = useState({ code: '', name: '', category: CATEGORIES[0], unit: 'boîte', unitPrice: '', minimumThreshold: '20', initialStock: '0', expiryDate: '' })
  const [submitted, setSubmitted] = useState(false)
  const set = (k: keyof typeof v, value: string) => setV({ ...v, [k]: value })
  const err = (cond: boolean, message: string) => (submitted && cond ? message : undefined)

  return (
    <form className={formStyles.form} noValidate onSubmit={(e) => {
      e.preventDefault(); setSubmitted(true)
      if (!v.code.trim() || !v.name.trim() || !v.expiryDate || !(Number(v.unitPrice) > 0)) return
      onSubmit({ code: v.code.trim(), name: v.name.trim(), category: v.category, unit: v.unit.trim() || 'unité', unitPrice: Number(v.unitPrice), minimumThreshold: Number(v.minimumThreshold) || 0, initialStock: Number(v.initialStock) || 0, expiryDate: v.expiryDate })
    }}>
      <div className={formStyles.grid2}>
        <FormField label="Code" error={err(!v.code.trim(), 'Obligatoire')}><input className={formStyles.control} value={v.code} onChange={(e) => set('code', e.target.value)} placeholder="MED-010" /></FormField>
        <FormField label="Catégorie"><select className={formStyles.control} value={v.category} onChange={(e) => set('category', e.target.value)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></FormField>
      </div>
      <FormField label="Désignation" error={err(!v.name.trim(), 'Obligatoire')}><input className={formStyles.control} value={v.name} onChange={(e) => set('name', e.target.value)} /></FormField>
      <div className={formStyles.grid2}>
        <FormField label="Unité"><input className={formStyles.control} value={v.unit} onChange={(e) => set('unit', e.target.value)} /></FormField>
        <FormField label="Prix unitaire (FCFA)" error={err(!(Number(v.unitPrice) > 0), 'Prix invalide')}><input type="number" min={0} className={formStyles.control} value={v.unitPrice} onChange={(e) => set('unitPrice', e.target.value)} /></FormField>
        <FormField label="Seuil d’alerte"><input type="number" min={0} className={formStyles.control} value={v.minimumThreshold} onChange={(e) => set('minimumThreshold', e.target.value)} /></FormField>
        <FormField label="Stock initial"><input type="number" min={0} className={formStyles.control} value={v.initialStock} onChange={(e) => set('initialStock', e.target.value)} /></FormField>
      </div>
      <FormField label="Date de péremption" error={err(!v.expiryDate, 'Obligatoire')}><input type="date" className={formStyles.control} value={v.expiryDate} onChange={(e) => set('expiryDate', e.target.value)} /></FormField>
      <div className={formStyles.footer}><Button variant="secondary" onClick={onCancel}>Annuler</Button><Button type="submit" disabled={busy}>Créer le produit</Button></div>
    </form>
  )
}

export function StockEntryForm({ product, onSubmit, onCancel, busy }: { product: Product; onSubmit: (v: StockEntryInput) => void; onCancel: () => void; busy?: boolean }) {
  const [type, setType] = useState<'in' | 'adjustment'>('in')
  const [quantity, setQuantity] = useState('')
  const [reason, setReason] = useState('Réception fournisseur')
  const q = Number.parseInt(quantity, 10)
  const invalid = !Number.isInteger(q) || q === 0 || (type === 'in' && q < 0) || !reason.trim()

  return (
    <form className={formStyles.form} noValidate onSubmit={(e) => { e.preventDefault(); if (!invalid) onSubmit({ productId: product.id, type, quantity: q, reason }) }}>
      <p>Stock actuel : <strong>{product.stockQuantity} {product.unit}</strong></p>
      <FormField label="Type de mouvement">
        <select className={formStyles.control} value={type} onChange={(e) => { const t = e.target.value as 'in' | 'adjustment'; setType(t); setReason(t === 'in' ? 'Réception fournisseur' : 'Inventaire : correction') }}>
          <option value="in">Réception de marchandise (+)</option>
          <option value="adjustment">Correction d’inventaire (+ ou −)</option>
        </select>
      </FormField>
      <FormField label={type === 'in' ? 'Quantité reçue' : 'Quantité à corriger (ex. -3)'}>
        <input type="number" className={formStyles.control} value={quantity} onChange={(e) => setQuantity(e.target.value)} autoFocus />
      </FormField>
      <FormField label="Motif"><input className={formStyles.control} value={reason} onChange={(e) => setReason(e.target.value)} /></FormField>
      <div className={formStyles.footer}><Button variant="secondary" onClick={onCancel}>Annuler</Button><Button type="submit" disabled={invalid || busy}>Enregistrer</Button></div>
    </form>
  )
}
