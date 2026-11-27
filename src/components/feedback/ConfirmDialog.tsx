import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { fr } from '@/core/i18n/fr'
import styles from './feedback.module.css'

interface ConfirmDialogProps {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  destructive?: boolean
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({ open, title, message, confirmLabel = fr.common.confirm, destructive, busy, onConfirm, onCancel }: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onCancel}
      footer={
        <>
          <Button variant="secondary" onClick={onCancel}>{fr.common.cancel}</Button>
          <Button variant={destructive ? 'danger' : 'primary'} onClick={onConfirm} disabled={busy}>{confirmLabel}</Button>
        </>
      }
    >
      <p className={styles.message}>{message}</p>
    </Modal>
  )
}
