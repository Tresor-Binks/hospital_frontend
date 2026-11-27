import { AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { fr } from '@/core/i18n/fr'
import styles from './feedback.module.css'

interface ErrorStateProps { title?: string; message?: string; onRetry?: () => void }

export function ErrorState({ title = fr.common.errorTitle, message, onRetry }: ErrorStateProps) {
  return (
    <div className={styles.center} role="alert">
      <div className={`${styles.iconWrap} ${styles.errorIcon}`}><AlertTriangle size={24} /></div>
      <h3 className={styles.title}>{title}</h3>
      {message && <p>{message}</p>}
      {onRetry && <Button variant="secondary" onClick={onRetry}>{fr.common.retry}</Button>}
    </div>
  )
}
