import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/Button'
import { FormField, formStyles } from '@/components/forms/FormField'
import { fr } from '@/core/i18n/fr'
import type { Patient } from '@/core/types'
import type { PatientInput } from '../services/patientService'

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const

const schema = z.object({
  lastName: z.string().trim().min(2, 'Le nom est obligatoire'),
  firstName: z.string().trim().min(2, 'Le prénom est obligatoire'),
  birthDate: z.string().min(1, 'La date de naissance est obligatoire')
    .refine((v) => new Date(v) <= new Date(), 'La date ne peut pas être dans le futur'),
  gender: z.enum(['M', 'F']),
  phone: z.string().trim().min(6, 'Numéro de téléphone invalide'),
  address: z.string().trim().min(2, 'L’adresse est obligatoire'),
  bloodGroup: z.enum(BLOOD_GROUPS).or(z.literal('')),
  insurer: z.string().trim(),
})
type FormValues = z.infer<typeof schema>

interface PatientFormProps {
  /** Patient à modifier ; absent pour une création. */
  initial?: Patient
  onSubmit: (values: PatientInput) => Promise<unknown> | void
  onCancel: () => void
}

export function PatientForm({ initial, onSubmit, onCancel }: PatientFormProps) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: initial
      ? { lastName: initial.lastName, firstName: initial.firstName, birthDate: initial.birthDate, gender: initial.gender, phone: initial.phone, address: initial.address, bloodGroup: initial.bloodGroup ?? '', insurer: initial.insurer ?? '' }
      : { lastName: '', firstName: '', birthDate: '', gender: 'F', phone: '', address: 'Pointe-Noire', bloodGroup: '', insurer: '' },
  })

  const submit = handleSubmit(async (v) => {
    await onSubmit({
      lastName: v.lastName, firstName: v.firstName, birthDate: v.birthDate, gender: v.gender,
      phone: v.phone, address: v.address,
      bloodGroup: v.bloodGroup === '' ? undefined : v.bloodGroup,
      insurer: v.insurer || undefined,
    })
  })

  return (
    <form className={formStyles.form} onSubmit={submit} noValidate>
      <div className={formStyles.grid2}>
        <FormField label="Nom" error={errors.lastName?.message}>
          <input className={formStyles.control} aria-invalid={!!errors.lastName} {...register('lastName')} />
        </FormField>
        <FormField label="Prénom" error={errors.firstName?.message}>
          <input className={formStyles.control} aria-invalid={!!errors.firstName} {...register('firstName')} />
        </FormField>
        <FormField label="Date de naissance" error={errors.birthDate?.message}>
          <input type="date" className={formStyles.control} aria-invalid={!!errors.birthDate} {...register('birthDate')} />
        </FormField>
        <FormField label="Sexe">
          <select className={formStyles.control} {...register('gender')}>
            <option value="F">Féminin</option>
            <option value="M">Masculin</option>
          </select>
        </FormField>
        <FormField label="Téléphone" error={errors.phone?.message}>
          <input className={formStyles.control} aria-invalid={!!errors.phone} {...register('phone')} />
        </FormField>
        <FormField label="Groupe sanguin">
          <select className={formStyles.control} {...register('bloodGroup')}>
            <option value="">Non renseigné</option>
            {BLOOD_GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </FormField>
      </div>
      <FormField label="Adresse" error={errors.address?.message}>
        <input className={formStyles.control} aria-invalid={!!errors.address} {...register('address')} />
      </FormField>
      <FormField label="Assurance (facultatif)">
        <input className={formStyles.control} {...register('insurer')} />
      </FormField>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <Button variant="secondary" onClick={onCancel}>{fr.common.cancel}</Button>
        <Button type="submit" disabled={isSubmitting}>{fr.common.save}</Button>
      </div>
    </form>
  )
}
