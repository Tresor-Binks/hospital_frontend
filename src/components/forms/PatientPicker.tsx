import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import type { Patient } from '@/core/types'
import { patientService } from '@/modules/patients/services/patientService'
import { computeAge } from '@/lib/format'
import { formStyles } from './FormField'
import styles from './forms.module.css'

interface PatientPickerProps { value: string; onChange: (patientId: string) => void; invalid?: boolean }

/** Recherche d'un patient actif par nom, prénom ou numéro de dossier. */
export function PatientPicker({ value, onChange, invalid }: PatientPickerProps) {
  const { data = [] } = useQuery({ queryKey: ['patients'], queryFn: patientService.list })
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const selected: Patient | undefined = data.find((p) => p.id === value)

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    return data.filter((p) => p.status === 'active' && (!q || `${p.lastName} ${p.firstName} ${p.recordNumber}`.toLowerCase().includes(q))).slice(0, 8)
  }, [data, query])

  if (selected) {
    return (
      <div className={styles.chip}>
        <span><strong>{selected.lastName.toUpperCase()} {selected.firstName}</strong> <span className={styles.pickerMuted}>· {selected.recordNumber} · {computeAge(selected.birthDate)} ans</span></span>
        <Button variant="ghost" iconOnly aria-label="Changer de patient" onClick={() => { onChange(''); setQuery('') }} icon={<X size={16} />} />
      </div>
    )
  }
  return (
    <div className={styles.picker}>
      <input
        className={formStyles.control} aria-invalid={invalid} placeholder="Rechercher un patient (nom, n° de dossier)…"
        value={query} onChange={(e) => { setQuery(e.target.value); setOpen(true) }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {open && (
        <div className={styles.pickerList}>
          {matches.length === 0 && <div className={styles.pickerItem}><span className={styles.pickerMuted}>Aucun patient trouvé</span></div>}
          {matches.map((p) => (
            <button type="button" key={p.id} className={styles.pickerItem} onMouseDown={() => { onChange(p.id); setOpen(false) }}>
              <span><strong>{p.lastName.toUpperCase()}</strong> {p.firstName}</span>
              <span className={styles.pickerMuted}>{p.recordNumber}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
