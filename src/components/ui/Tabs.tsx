import styles from './ui.module.css'

interface TabsProps<V extends string> {
  value: V
  onChange: (value: V) => void
  options: { value: V; label: string; count?: number }[]
}

/** Sélecteur d'onglets compact pour filtrer une liste par grande catégorie. */
export function Tabs<V extends string>({ value, onChange, options }: TabsProps<V>) {
  return (
    <div className={styles.tabs} role="tablist">
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={o.value === value} className={`${styles.tab} ${o.value === value ? styles.tabActive : ''}`} onClick={() => onChange(o.value)}>
          {o.label}{o.count !== undefined && <span className={styles.tabCount}>{o.count}</span>}
        </button>
      ))}
    </div>
  )
}
