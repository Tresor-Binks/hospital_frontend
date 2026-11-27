import type { ReactNode } from 'react'
import styles from './ui.module.css'

interface CardProps { title?: string; actions?: ReactNode; children: ReactNode; flush?: boolean }

export function Card({ title, actions, children, flush }: CardProps) {
  return (
    <section className={styles.card}>
      {(title || actions) && (
        <header className={styles.cardHeader}>
          <span>{title}</span>
          {actions}
        </header>
      )}
      <div className={flush ? undefined : styles.cardBody}>{children}</div>
    </section>
  )
}
