import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Lock, Unlock } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { FormField, formStyles } from '@/components/forms/FormField'
import { useAction } from '@/core/api/useAction'
import type { CashSession } from '@/core/types'
import { formatDateTime, formatMoney } from '@/lib/format'
import { cashierService } from '../services/cashierService'
import styles from './cashier.module.css'

/** Ouverture et clôture de la caisse du caissier connecté. */
export function SessionPanel({ session, loading }: { session: CashSession | null | undefined; loading: boolean }) {
  const [opening, setOpening] = useState('50000')
  const [closing, setClosing] = useState(false)
  const [counted, setCounted] = useState('')
  const payments = useQuery({ queryKey: ['payments'], queryFn: cashierService.listPayments, enabled: !!session })
  const collected = (payments.data ?? []).filter((p) => p.cashSessionId === session?.id).reduce((s, p) => s + p.amount, 0)

  const open = useAction(cashierService.openSession, { success: 'Caisse ouverte : vous pouvez encaisser' })
  const close = useAction(cashierService.closeSession, { success: 'Caisse clôturée', onSuccess: () => { setClosing(false); setCounted('') } })
  const countedValue = Number(counted)
  const gap = counted === '' ? null : countedValue - (session?.expectedBalance ?? 0)

  if (loading) return null
  return (
    <Card title="Ma caisse">
      {!session ? (
        <>
          <div className={styles.openState}><span className={`${styles.dot} ${styles.dotOff}`} /> Caisse fermée : ouvrez-la pour commencer à encaisser.</div>
          <div className={styles.sessionBar}>
            <FormField label="Fond de caisse (FCFA)">
              <input type="number" min={0} className={formStyles.control} value={opening} onChange={(e) => setOpening(e.target.value)} />
            </FormField>
            <Button icon={<Unlock size={16} />} disabled={open.isPending} onClick={() => open.mutate(Number(opening))}>Ouvrir la caisse</Button>
          </div>
        </>
      ) : (
        <>
          <div className={styles.openState}><span className={styles.dot} /> Caisse ouverte depuis le {formatDateTime(session.openedAt)}</div>
          <div className={styles.sessionGrid}>
            <div className={styles.kpi}><div className={styles.kpiLabel}>Fond de caisse</div><div className={styles.kpiValue}>{formatMoney(session.openingBalance)}</div></div>
            <div className={styles.kpi}><div className={styles.kpiLabel}>Encaissé (tous modes)</div><div className={styles.kpiValue}>{formatMoney(collected)}</div></div>
            <div className={styles.kpi}><div className={styles.kpiLabel}>Espèces attendues en caisse</div><div className={styles.kpiValue}>{formatMoney(session.expectedBalance)}</div></div>
          </div>
          <Button variant="secondary" icon={<Lock size={16} />} onClick={() => setClosing(true)}>Clôturer la caisse</Button>
          <Modal
            open={closing} title="Clôturer la caisse" onClose={() => setClosing(false)}
            footer={<><Button variant="secondary" onClick={() => setClosing(false)}>Annuler</Button><Button disabled={close.isPending || counted === ''} onClick={() => close.mutate({ id: session.id, countedCash: countedValue })}>Clôturer</Button></>}
          >
            <p style={{ marginBottom: 12 }}>Comptez les espèces présentes en caisse. Attendu : <strong>{formatMoney(session.expectedBalance)}</strong>.</p>
            <FormField label="Espèces comptées (FCFA)">
              <input type="number" min={0} className={formStyles.control} value={counted} onChange={(e) => setCounted(e.target.value)} autoFocus />
            </FormField>
            {gap !== null && <p className={styles.gap} style={{ color: gap === 0 ? 'var(--success)' : 'var(--danger)' }}>{gap === 0 ? 'Aucun écart' : `Écart : ${gap > 0 ? '+' : ''}${formatMoney(gap)}`}</p>}
          </Modal>
        </>
      )}
    </Card>
  )
}
