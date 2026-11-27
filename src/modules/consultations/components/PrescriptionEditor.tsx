import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { FormField, formStyles } from '@/components/forms/FormField'
import type { PrescriptionLine } from '@/core/types'
import { formatMoney } from '@/lib/format'
import { consultationService } from '../services/consultationService'
import styles from '../pages/consultations.module.css'

interface Props { lines: PrescriptionLine[]; onChange: (lines: PrescriptionLine[]) => void; readOnly?: boolean }

export function PrescriptionEditor({ lines, onChange, readOnly }: Props) {
  const products = useQuery({ queryKey: ['products', 'prescribable'], queryFn: consultationService.listPrescribable })
  const [productId, setProductId] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [posology, setPosology] = useState('')
  const stockOf = (id: string) => products.data?.find((p) => p.id === id)?.stockQuantity

  const add = () => {
    const product = products.data?.find((p) => p.id === productId)
    const qty = Number.parseInt(quantity, 10)
    if (!product || !(qty > 0)) return
    const existing = lines.find((l) => l.productId === product.id)
    onChange(existing
      ? lines.map((l) => (l.productId === product.id ? { ...l, quantity: l.quantity + qty, posology: posology.trim() || l.posology } : l))
      : [...lines, { productId: product.id, productName: product.name, quantity: qty, unitPrice: product.unitPrice, posology: posology.trim() }])
    setProductId(''); setQuantity('1'); setPosology('')
  }

  return (
    <div>
      {!readOnly && (
        <div className={styles.rxAdd}>
          <FormField label="Médicament">
            <select className={formStyles.control} value={productId} onChange={(e) => setProductId(e.target.value)}>
              <option value="">Choisir…</option>
              {products.data?.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.stockQuantity} en stock)</option>)}
            </select>
          </FormField>
          <FormField label="Quantité">
            <input type="number" min={1} className={formStyles.control} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          </FormField>
          <FormField label="Posologie">
            <input className={formStyles.control} value={posology} onChange={(e) => setPosology(e.target.value)} placeholder="1 comprimé 3 fois par jour" />
          </FormField>
          <Button variant="secondary" icon={<Plus size={16} />} disabled={!productId} onClick={add}>Ajouter</Button>
        </div>
      )}
      {lines.length === 0 ? (
        <p className={styles.muted}>Aucun médicament prescrit.</p>
      ) : (
        <table className={styles.lines}>
          <tbody>
            {lines.map((l) => {
              const stock = stockOf(l.productId)
              return (
                <tr key={l.productId}>
                  <td><strong>{l.productName}</strong> × {l.quantity}<div className={styles.muted}>{l.posology || 'Posologie non précisée'}</div></td>
                  <td>{stock !== undefined && stock < l.quantity && <Badge tone="warning">Stock insuffisant</Badge>}</td>
                  <td style={{ textAlign: 'right' }}>{formatMoney(l.quantity * l.unitPrice)}</td>
                  {!readOnly && <td style={{ width: 40 }}><Button variant="ghost" iconOnly aria-label={`Retirer ${l.productName}`} onClick={() => onChange(lines.filter((x) => x.productId !== l.productId))} icon={<Trash2 size={16} />} /></td>}
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </div>
  )
}
