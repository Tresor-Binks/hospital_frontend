import type { ReactNode } from 'react'
import styles from './ui.module.css'

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info'

export function Badge({ tone = 'neutral', children }: { tone?: BadgeTone; children: ReactNode }) {
  const toneClass = tone === 'danger' ? styles.dangerBadge : styles[tone]
  return <span className={`${styles.badge} ${toneClass}`}>{children}</span>
}
