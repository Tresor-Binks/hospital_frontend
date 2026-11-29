import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Banknote, Calculator, CalendarClock, CalendarPlus, ClipboardList, Coins, FileClock, Pill, PackageX, Receipt,
  Settings, ShieldCheck, Stethoscope, UserCog, UserPlus, Users, Activity, FlaskConical, BedDouble, Siren, Truck, BriefcaseBusiness, Boxes, type LucideIcon,
} from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from 'recharts'
import { PageHeader } from '@/components/layout/PageHeader'
import { StatCard } from '@/components/data/StatCard'
import { Card } from '@/components/ui/Card'
import { Loader } from '@/components/feedback/Loader'
import { ErrorState } from '@/components/feedback/ErrorState'
import { useAuth } from '@/core/auth/AuthContext'
import { useModules } from '@/core/modules/ModulesContext'
import type { ModuleId, PermissionCode } from '@/core/types'
import { formatMoney } from '@/lib/format'
import { dashboardService } from '../services/dashboardService'
import type { DashboardOverview } from '../types'
import styles from './dashboard.module.css'

const PIE_COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)']
const tooltipStyle = { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)' }

interface QuickAction { label: string; to: string; permission: PermissionCode; module: ModuleId; icon: LucideIcon }
const QUICK_ACTIONS: QuickAction[] = [
  { label: 'Nouveau patient', to: '/patients?new=1', permission: 'patients:manage', module: 'patients', icon: UserPlus },
  { label: 'Nouvelle admission', to: '/accueil?new=1', permission: 'reception:manage', module: 'reception', icon: ClipboardList },
  { label: 'Nouveau rendez-vous', to: '/rendez-vous?new=1', permission: 'appointments:manage', module: 'appointments', icon: CalendarPlus },
  { label: 'Ouvrir la salle d’attente', to: '/consultations', permission: 'consultations:manage', module: 'consultations', icon: Stethoscope },
  { label: 'Encaisser une facture', to: '/caisse', permission: 'cashier:manage', module: 'cashier', icon: Banknote },
  { label: 'Délivrer une ordonnance', to: '/pharmacie', permission: 'pharmacy:manage', module: 'pharmacy', icon: Pill },
  { label: 'Nouvelle facture', to: '/facturation?new=1', permission: 'billing:manage', module: 'billing', icon: Receipt },
  { label: 'Traiter les analyses', to: '/laboratoire', permission: 'laboratory:manage', module: 'laboratory', icon: FlaskConical },
  { label: 'Traiter les examens d’imagerie', to: '/imagerie', permission: 'imaging:manage', module: 'imaging', icon: Boxes },
  { label: 'Gérer les lits', to: '/hospitalisation', permission: 'hospitalization:manage', module: 'hospitalization', icon: BedDouble },
  { label: 'Nouvelle arrivée aux urgences', to: '/urgences?new=1', permission: 'emergency:manage', module: 'emergency', icon: Siren },
  { label: 'Nouvelle commande', to: '/achats?new=1', permission: 'procurement:manage', module: 'procurement', icon: Truck },
  { label: 'Nouvelle écriture', to: '/comptabilite?new=1', permission: 'accounting:manage', module: 'accounting', icon: Calculator },
  { label: 'Gérer les modules', to: '/administration', permission: 'administration:manage', module: 'administration', icon: Settings },
  { label: 'Nouvel utilisateur', to: '/utilisateurs?new=1', permission: 'users:manage', module: 'users', icon: UserCog },
  { label: 'Consulter le journal d’audit', to: '/audit', permission: 'audit:view', module: 'audit', icon: ShieldCheck },
]

export default function DashboardPage() {
  const { user, role, can } = useAuth()
  const { isEnabled } = useModules()
  const query = useQuery({ queryKey: ['dashboard'], queryFn: dashboardService.getOverview, refetchInterval: 20_000 })

  if (query.isLoading) return <Loader />
  if (query.error || !query.data) return <ErrorState onRetry={() => query.refetch()} />
  const d: DashboardOverview = query.data
  const allowed = (permission: PermissionCode, module: ModuleId) => can(permission) && isEnabled(module)

  const stats: { show: boolean; label: string; value: string | number; icon: LucideIcon; hint?: string }[] = [
    { show: allowed('patients:view', 'patients'), label: 'Patients actifs', value: d.registeredPatients, icon: Users },
    { show: allowed('reception:view', 'reception'), label: 'Arrivées aujourd’hui', value: d.arrivalsToday, icon: ClipboardList },
    { show: allowed('appointments:view', 'appointments'), label: 'Rendez-vous du jour', value: d.appointmentsToday, icon: CalendarClock },
    { show: allowed('appointments:view', 'appointments'), label: 'En salle d’attente', value: d.waitingNow, icon: FileClock },
    { show: allowed('consultations:view', 'consultations'), label: 'Consultations aujourd’hui', value: d.consultationsToday, icon: Stethoscope },
    { show: allowed('billing:view', 'billing'), label: 'Factures à encaisser', value: formatMoney(d.unpaidTotal), icon: Receipt, hint: `${d.unpaidCount} facture${d.unpaidCount > 1 ? 's' : ''}` },
    { show: allowed('cashier:view', 'cashier'), label: 'Encaissé aujourd’hui', value: formatMoney(d.collectedToday), icon: Coins },
    { show: allowed('pharmacy:view', 'pharmacy'), label: 'Ordonnances à délivrer', value: d.prescriptionsReady, icon: Pill, hint: `${d.prescriptionsAwaitingPayment} en attente de paiement` },
    { show: allowed('pharmacy:view', 'pharmacy'), label: 'Produits sous le seuil', value: d.lowStockProducts, icon: PackageX },
    { show: allowed('laboratory:view', 'laboratory') || allowed('imaging:view', 'imaging'), label: 'Examens à traiter', value: d.examsToProcess, icon: FlaskConical },
    { show: allowed('hospitalization:view', 'hospitalization'), label: 'Lits occupés', value: `${d.bedsUsed} / ${d.bedsTotal}`, icon: BedDouble, hint: `${d.stayRequests} demande(s) de lit` },
    { show: allowed('emergency:view', 'emergency'), label: 'Urgences en attente', value: d.emergenciesWaiting, icon: Siren },
    { show: allowed('procurement:view', 'procurement'), label: 'Commandes en cours', value: d.ordersOpen, icon: Truck },
    { show: allowed('hr:view', 'hr'), label: 'Congés à traiter', value: d.leavesPending, icon: BriefcaseBusiness },
    { show: allowed('audit:view', 'audit'), label: 'Actions tracées aujourd’hui', value: d.auditToday, icon: Activity },
    { show: allowed('users:view', 'users'), label: 'Utilisateurs actifs', value: d.activeUsers, icon: UserCog },
  ]
  const actions = QUICK_ACTIONS.filter((a) => allowed(a.permission, a.module))
  const showFinance = allowed('billing:view', 'billing') || allowed('cashier:view', 'cashier')
  const showConsultations = allowed('consultations:view', 'consultations')

  return (
    <>
      <PageHeader title={`Bonjour, ${user?.fullName ?? ''}`} description={`${role?.label ?? ''} · ${new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}`} />

      {actions.length > 0 && (
        <div className={styles.actions}>
          {actions.map(({ label, to, icon: Icon }) => (
            <Link key={label} to={to} className={styles.action}><Icon size={18} />{label}</Link>
          ))}
        </div>
      )}

      <div className={styles.stats}>
        {stats.filter((s) => s.show).map((s) => <StatCard key={s.label} label={s.label} value={s.value} icon={s.icon} hint={s.hint} />)}
      </div>

      <div className={styles.charts}>
        {showConsultations && (
          <Card title="Consultations des 7 derniers jours">
            <div className={styles.chart}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={d.consultationsByDay}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                  <XAxis dataKey="label" stroke="var(--text-muted)" fontSize={12} />
                  <YAxis stroke="var(--text-muted)" fontSize={12} allowDecimals={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line type="monotone" dataKey="value" name="Consultations" stroke="var(--chart-1)" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        )}
        {showFinance && (
          <Card title="Encaissements des 7 derniers jours">
            <div className={styles.chart}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={d.revenueByDay}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                  <XAxis dataKey="label" stroke="var(--text-muted)" fontSize={12} />
                  <YAxis stroke="var(--text-muted)" fontSize={12} tickFormatter={(v: number) => `${Math.round(v / 1000)} k`} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => formatMoney(Number(v))} />
                  <Bar dataKey="value" name="Encaissé" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        )}
        {showFinance && d.paymentMethods.length > 0 && (
          <Card title="Répartition par mode de paiement">
            <div className={styles.chart}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={d.paymentMethods} dataKey="value" nameKey="label" innerRadius={50} outerRadius={85} paddingAngle={2}>
                    {d.paymentMethods.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => formatMoney(Number(v))} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>
        )}
      </div>
    </>
  )
}
