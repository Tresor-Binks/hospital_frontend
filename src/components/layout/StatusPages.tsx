import { Link } from 'react-router-dom'
import { Ban, PowerOff, SearchX } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import styles from '@/components/feedback/feedback.module.css'

function StatusPage({ icon, title, message }: { icon: React.ReactNode; title: string; message: string }) {
  return (
    <div className={styles.center}>
      <div className={styles.iconWrap}>{icon}</div>
      <h2 className={styles.title}>{title}</h2>
      <p>{message}</p>
      <Link to="/"><Button variant="secondary">Retour au tableau de bord</Button></Link>
    </div>
  )
}

export const AccessDeniedPage = () => (
  <StatusPage icon={<Ban size={24} />} title="Accès refusé" message="Votre profil n’a pas l’autorisation d’ouvrir cette page." />
)
export const ModuleDisabledPage = () => (
  <StatusPage icon={<PowerOff size={24} />} title="Module désactivé" message="Ce module a été désactivé par un administrateur." />
)
export const NotFoundPage = () => (
  <StatusPage icon={<SearchX size={24} />} title="Page introuvable" message="L’adresse demandée n’existe pas." />
)
