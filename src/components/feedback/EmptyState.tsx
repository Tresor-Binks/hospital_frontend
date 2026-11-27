import { Inbox } from 'lucide-react'
import type { ReactNode } from 'react'
import styles from './feedback.module.css'

interface EmptyStateProps { title: string; hint?: string; action?: ReactNode }

export function EmptyState({ title, hint, action }: EmptyStateProps) {
  return (
    <div className={styles.center}>
      <div className={styles.iconWrap}><Inbox size={24} /></div>
      <h3 className={styles.title}>{title}</h3>
      {hint && <p>{hint}</p>}
      {action}
    </div>
  )
}
