import styles from './feedback.module.css'

export function Loader({ label = 'Chargement…' }: { label?: string }) {
  return (
    <div className={styles.center} role="status" aria-live="polite">
      <div className={styles.spinner} />
      <span>{label}</span>
    </div>
  )
}
