import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { FormField, formStyles } from '@/components/forms/FormField'
import { PatientPicker } from '@/components/forms/PatientPicker'
import { SERVICES, doctorsForService } from '@/mocks/shared'
import type { NewAdmissionInput } from '../services/admissionService'

/** Admission d'un patient qui se présente sans rendez-vous. */
export function AdmissionForm({ onSubmit, onCancel, busy }: { onSubmit: (v: NewAdmissionInput) => void; onCancel: () => void; busy?: boolean }) {
  const [patientId, setPatientId] = useState('')
  const [service, setService] = useState<string>(SERVICES[0])
  const [doctorName, setDoctorName] = useState(doctorsForService(SERVICES[0])[0])
  const [reason, setReason] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const doctors = doctorsForService(service)
  const onService = (value: string) => { setService(value); setDoctorName(doctorsForService(value)[0]) }
  const invalid = !patientId || !reason.trim()

  return (
    <form className={formStyles.form} noValidate onSubmit={(e) => { e.preventDefault(); setSubmitted(true); if (!invalid) onSubmit({ patientId, service, doctorName, reason: reason.trim() }) }}>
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
            {doctors.map((d) => <option key={d}>{d}</option>)}
          </select>
        </FormField>
      </div>
      <FormField label="Motif de la visite" error={submitted && !reason.trim() ? 'Le motif est obligatoire' : undefined}>
        <input className={formStyles.control} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ex. fièvre depuis 3 jours" />
      </FormField>
      <p className={formStyles.hint}>Le patient sera placé dans la file d’attente de {doctorName}.</p>
      <div className={formStyles.footer}>
        <Button variant="secondary" onClick={onCancel}>Annuler</Button>
        <Button type="submit" disabled={busy}>Admettre le patient</Button>
      </div>
    </form>
  )
}
