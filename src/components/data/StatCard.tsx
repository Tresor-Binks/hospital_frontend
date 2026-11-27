import type { LucideIcon } from 'lucide-react'
import styles from './data.module.css'

interface StatCardProps { label: string; value: string | number; icon: LucideIcon; hint?: string }

export function StatCard({ label, value, icon: Icon, hint }: StatCardProps) {
  return (
    <div className={styles.stat}>
      <div className={styles.statIcon}><Icon size={22} /></div>
      <div>
        <div className={styles.statLabel}>{label}</div>
        <div className={styles.statValue}>{value}</div>
        {hint && <div className={styles.statHint}>{hint}</div>}
      </div>
    </div>
  )
}
