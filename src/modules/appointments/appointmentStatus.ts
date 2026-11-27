import type { AppointmentStatus } from '@/core/types'
import type { StatusMap } from '@/components/ui/StatusBadge'

export const APPOINTMENT_STATUS: StatusMap<AppointmentStatus> = {
  scheduled: { label: 'Planifié', tone: 'info' },
  checkedIn: { label: 'Arrivé', tone: 'warning' },
  inConsultation: { label: 'En consultation', tone: 'success' },
  done: { label: 'Terminé', tone: 'neutral' },
  cancelled: { label: 'Annulé', tone: 'danger' },
}
