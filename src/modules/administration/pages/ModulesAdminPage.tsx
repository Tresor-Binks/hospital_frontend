import { PageHeader } from '@/components/layout/PageHeader'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { useToast } from '@/components/feedback/ToastProvider'
import { useAuth } from '@/core/auth/AuthContext'
import { CORE_MODULES, MODULE_LABELS, MODULE_REQUIRES, dependentsOf } from '@/core/modules/dependencies'
import { useModules } from '@/core/modules/ModulesContext'
import { MODULES } from '@/core/modules/registry'
import { GROUP_ORDER } from '@/core/modules/useVisibleModules'
import styles from './modulesAdmin.module.css'

export default function ModulesAdminPage() {
  const { isEnabled, setEnabled } = useModules()
  const { can } = useAuth()
  const toast = useToast()
  const canManage = can('administration:manage')

  const toggle = async (id: (typeof MODULES)[number]['id'], enabled: boolean, label: string) => {
    try {
      await setEnabled(id, enabled)
      toast.success(`Service « ${label} » ${enabled ? 'activé' : 'désactivé'}`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Action impossible')
    }
  }

  return (
    <>
      <PageHeader title="Services de l’établissement" description="Activez uniquement les services dont votre établissement dispose. Un service désactivé disparaît des menus, et les autres services cessent de le proposer (ex. plus de prescription sans pharmacie)." />
      <div className={styles.stack}>
        {GROUP_ORDER.map((group) => {
          const modules = MODULES.filter((m) => m.group === group)
          if (modules.length === 0) return null
          return (
            <Card key={group} title={group} flush>
              {modules.map((m) => {
                const Icon = m.icon
                const core = CORE_MODULES.includes(m.id)
                const needs = (MODULE_REQUIRES[m.id] ?? []).map((r) => MODULE_LABELS[r])
                const usedBy = dependentsOf(m.id).map((d) => MODULE_LABELS[d])
                return (
                  <div key={m.id} className={styles.row}>
                    <Icon size={18} />
                    <div className={styles.info}>
                      <div className={styles.name}>{m.label}{core && <Badge tone="info">Essentiel</Badge>}</div>
                      <div className={styles.desc}>
                        {m.description}
                        {needs.length > 0 && ` · Nécessite : ${needs.join(', ')}`}
                        {usedBy.length > 0 && ` · Utilisé par : ${usedBy.join(', ')}`}
                      </div>
                    </div>
                    <label className={styles.switch}>
                      <input type="checkbox" checked={isEnabled(m.id)} disabled={!canManage || core} onChange={(e) => toggle(m.id, e.target.checked, m.label)} aria-label={`Activer le module ${m.label}`} />
                      <span className={styles.slider} />
                    </label>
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
