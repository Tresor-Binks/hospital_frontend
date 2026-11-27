import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { FormField, formStyles } from '@/components/forms/FormField'
import { ACCOUNTS, type NewJournalEntryInput } from '../services/ledgerService'

const today = () => new Date().toISOString().slice(0, 10)

/** Écriture en partie double : le même montant est débité d'un compte et crédité sur un autre. */
export function JournalEntryForm({ onSubmit, onCancel, busy }: { onSubmit: (v: NewJournalEntryInput) => void; onCancel: () => void; busy?: boolean }) {
  const [date, setDate] = useState(today)
  const [description, setDescription] = useState('')
  const [debitAccount, setDebit] = useState('601')
  const [creditAccount, setCredit] = useState('571')
  const [amount, setAmount] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const sameAccount = debitAccount === creditAccount
  const invalid = !description.trim() || !(Number(amount) > 0) || sameAccount

  const accountSelect = (value: string, set: (v: string) => void) => (
    <select className={formStyles.control} value={value} onChange={(e) => set(e.target.value)}>{ACCOUNTS.map((a) => <option key={a.code} value={a.code}>{a.code} · {a.label}</option>)}</select>
  )
  return (
    <form className={formStyles.form} noValidate onSubmit={(e) => { e.preventDefault(); setSubmitted(true); if (!invalid) onSubmit({ date, description, debitAccount, creditAccount, amount: Number(amount) }) }}>
      <div className={formStyles.grid2}>
        <FormField label="Date"><input type="date" className={formStyles.control} value={date} onChange={(e) => setDate(e.target.value)} /></FormField>
        <FormField label="Montant (FCFA)" error={submitted && !(Number(amount) > 0) ? 'Montant invalide' : undefined}><input type="number" min={1} className={formStyles.control} value={amount} onChange={(e) => setAmount(e.target.value)} /></FormField>
      </div>
      <FormField label="Libellé" error={submitted && !description.trim() ? 'Obligatoire' : undefined}><input className={formStyles.control} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ex. achat de petit matériel" /></FormField>
      <div className={formStyles.grid2}>
        <FormField label="Compte débité">{accountSelect(debitAccount, setDebit)}</FormField>
        <FormField label="Compte crédité" error={sameAccount ? 'Doit différer du compte débité' : undefined}>{accountSelect(creditAccount, setCredit)}</FormField>
      </div>
      <div className={formStyles.footer}><Button variant="secondary" onClick={onCancel}>Annuler</Button><Button type="submit" disabled={busy}>Enregistrer l’écriture</Button></div>
    </form>
  )
}
