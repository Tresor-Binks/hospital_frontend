import { Construction } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { PageHeader } from './PageHeader'
import styles from './layout.module.css'

interface Props { title: string; description: string; plannedFeatures: string[] }

/** Page d'un module dont la structure est prête mais qui n'est pas encore développé. */
export function ModulePlaceholderPage({ title, description, plannedFeatures }: Props) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <div className={styles.notice}>
        <Construction size={18} />
        <span>Module en préparation : aucune fonctionnalité n’est encore opérationnelle ici.</span>
      </div>
      <Card title="Fonctionnalités prévues">
        <ul className={styles.featureList}>
          {plannedFeatures.map((f) => <li key={f}>{f}</li>)}
        </ul>
      </Card>
    </>
  )
}
