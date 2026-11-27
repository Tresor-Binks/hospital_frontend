import { useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { FormField, formStyles } from '@/components/forms/FormField'
import { useAction } from '@/core/api/useAction'
import type { Invoice, Payment, PaymentMethod } from '@/core/types'
import { formatDateTime, formatMoney } from '@/lib/format'
import { invoiceBalance } from '@/modules/billing/services/invoiceService'
import { PAYMENT_METHODS } from '../methods'
import { cashierService } from '../services/cashierService'
import styles from './cashier.module.css'

export function Receipt({ payment }: { payment: Payment }) {
  return (
    <div className={styles.receipt}>
      <div className={styles.receiptRow}><span>Facture</span><strong>{payment.invoiceNumber}</strong></div>
      <div className={styles.receiptRow}><span>Patient</span><strong>{payment.patientName}</strong></div>
      <div className={styles.receiptRow}><span>Mode de paiement</span><strong>{PAYMENT_METHODS[payment.method]}</strong></div>
      <div className={styles.receiptRow}><span>Date</span><strong>{formatDateTime(payment.paidAt)}</strong></div>
      <div className={styles.receiptRow}><span>Caissier</span><strong>{payment.cashierName}</strong></div>
      <div className={`${styles.receiptRow} ${styles.receiptTotal}`}><span>Montant reçu</span><span>{formatMoney(payment.amount)}</span></div>
    </div>
  )
}

/** Encaissement d'une facture, suivi d'un reçu. */
export function PaymentModal({ invoice, onClose }: { invoice: Invoice | null; onClose: () => void }) {
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState<PaymentMethod>('cash')
  const [receipt, setReceipt] = useState<Payment | null>(null)
  const collect = useAction(cashierService.collect, { success: 'Paiement enregistré', onSuccess: (p) => setReceipt(p) })

  const close = () => { setAmount(''); setMethod('cash'); setReceipt(null); onClose() }
  if (!invoice) return null
  const balance = invoiceBalance(invoice)
  const value = amount === '' ? balance : Number(amount)
  const invalid = !(value > 0) || value > balance

  return (
    <Modal
      open title={receipt ? 'Reçu de paiement' : `Encaisser ${invoice.number}`} onClose={close}
      footer={receipt
        ? <Button onClick={close}>Terminer</Button>
        : <><Button variant="secondary" onClick={close}>Annuler</Button><Button disabled={invalid || collect.isPending} onClick={() => collect.mutate({ invoiceId: invoice.id, amount: value, method })}>Valider le paiement</Button></>}
    >
      {receipt ? <Receipt payment={receipt} /> : (
        <div className={formStyles.form}>
          <p><strong>{invoice.patientName}</strong><br />Total {formatMoney(invoice.total)} · déjà payé {formatMoney(invoice.amountPaid)} · <strong>reste {formatMoney(balance)}</strong></p>
          <FormField label="Montant reçu (FCFA)" error={value > balance ? 'Supérieur au reste à payer' : undefined}>
            <input type="number" min={1} className={formStyles.control} value={amount} placeholder={String(balance)} onChange={(e) => setAmount(e.target.value)} autoFocus />
          </FormField>
          <FormField label="Mode de paiement">
            <select className={formStyles.control} value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
              {Object.entries(PAYMENT_METHODS).map(([v, label]) => <option key={v} value={v}>{label}</option>)}
            </select>
          </FormField>
        </div>
      )}
    </Modal>
  )
}
