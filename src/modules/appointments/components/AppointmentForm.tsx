import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { FormField, formStyles } from '@/components/forms/FormField'
import { PatientPicker } from '@/components/forms/PatientPicker'
import { SERVICES, doctorsForService } from '@/mocks/shared'
import type { NewAppointmentInput } from '../services/appointmentService'

const pad = (n: number) => String(n).padStart(2, '0')
/** Prochaine heure pleine, au format attendu par <input type="datetime-local">. */
function nextHour(): string {
  const d = new Date()
  d.setHours(d.getHours() + 1, 0, 0, 0)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`
}

export function AppointmentForm({ onSubmit, onCancel, busy }: { onSubmit: (v: NewAppointmentInput) => void; onCancel: () => void; busy?: boolean }) {
  const [patientId, setPatientId] = useState('')
  const [service, setService] = useState<string>(SERVICES[0])
  const [doctorName, setDoctorName] = useState(doctorsForService(SERVICES[0])[0])
  const [when, setWhen] = useState(nextHour)
  const [reason, setReason] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const onService = (value: string) => { setService(value); setDoctorName(doctorsForService(value)[0]) }
  const invalid = !patientId || !when || !reason.trim()

  return (
    <form className={formStyles.form} noValidate onSubmit={(e) => {
      e.preventDefault(); setSubmitted(true)
      if (!invalid) onSubmit({ patientId, service, doctorName, scheduledAt: new Date(when).toISOString(), reason: reason.trim() })
    }}>
      <FormField label="Patient" error={submitted && !patientId ? 'Sélectionnez un patient' : undefined}>
        <PatientPicker value={patientId} onChange={setPatientId} invalid={submitted && !patientId} />
      </FormField>
      <div className={formStyles.grid2}>
        <FormField label="Service">
          <select className={formStyles.control} value={service} onChange={(e) => onService(e.target.value)}>
            {SERVICES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </FormField>
        <FormField label="Médecin">
          <select className={formStyles.control} value={doctorName} onChange={(e) => setDoctorName(e.target.value)}>
            {doctorsForService(service).map((d) => <option key={d}>{d}</option>)}
          </select>
        </FormField>
      </div>
      <FormField label="Date et heure" error={submitted && !when ? 'La date est obligatoire' : undefined}>
        <input type="datetime-local" className={formStyles.control} value={when} onChange={(e) => setWhen(e.target.value)} />
      </FormField>
      <FormField label="Motif" error={submitted && !reason.trim() ? 'Le motif est obligatoire' : undefined}>
        <input className={formStyles.control} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ex. suivi de grossesse" />
      </FormField>
      <div className={formStyles.footer}>
        <Button variant="secondary" onClick={onCancel}>Annuler</Button>
        <Button type="submit" disabled={busy}>Planifier le rendez-vous</Button>
      </div>
    </form>
  )
}
