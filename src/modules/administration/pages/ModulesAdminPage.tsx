import { PageHeader } from '@/components/layout/PageHeader'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { useAuth } from '@/core/auth/AuthContext'
import { useModules } from '@/core/modules/ModulesContext'
import { MODULES } from '@/core/modules/registry'
import { GROUP_ORDER } from '@/core/modules/useVisibleModules'
import styles from './modulesAdmin.module.css'

export default function ModulesAdminPage() {
  const { isEnabled, setEnabled } = useModules()
  const { can } = useAuth()
  const canManage = can('administration:manage')

  return (
    <>
      <PageHeader title="Modules" description="Activez ou désactivez les modules de l’établissement. Un module désactivé disparaît du menu et ses pages deviennent inaccessibles." />
      <div className={styles.stack}>
        {GROUP_ORDER.map((group) => {
          const modules = MODULES.filter((m) => m.group === group)
          if (modules.length === 0) return null
          return (
            <Card key={group} title={group} flush>
              {modules.map((m) => {
                const Icon = m.icon
                const enabled = isEnabled(m.id)
                return (
                  <div key={m.id} className={styles.row}>
                    <Icon size={18} />
                    <div className={styles.info}>
                      <div className={styles.name}>
                        {m.label} {!m.implemented && <Badge tone="warning">En préparation</Badge>}
                      </div>
                      <div className={styles.desc}>{m.description}</div>
                    </div>
                    <label className={styles.switch}>
                      <input
                        type="checkbox"
                        checked={enabled}
                        disabled={!canManage || m.alwaysEnabled}
                        onChange={(e) => setEnabled(m.id, e.target.checked)}
                        aria-label={`Activer le module ${m.label}`}
                      />
                      <span className={styles.slider} />
                    </label>
                    {m.alwaysEnabled && <span className={styles.locked}>Toujours actif</span>}
                  </div>
                )
              })}
            </Card>
          )
        })}
      </div>
    </>
  )
}
