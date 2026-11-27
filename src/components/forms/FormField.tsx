import type { ReactNode } from 'react'
import styles from './forms.module.css'

interface FormFieldProps { label: string; error?: string; children: ReactNode }

/** Enveloppe harmonisée : libellé + champ + message d'erreur. */
export function FormField({ label, error, children }: FormFieldProps) {
  return (
    <label className={styles.field}>
      <span className={styles.label}>{label}</span>
      {children}
      {error && <span className={styles.error} role="alert">{error}</span>}
    </label>
  )
}

export { styles as formStyles }
