import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Activity, BedDouble, Coins, Download, FlaskConical, PackageX, ScanLine, Siren, Stethoscope, TrendingUp, Truck, Wallet } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { PageHeader } from '@/components/layout/PageHeader'
import { StatCard } from '@/components/data/StatCard'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Tabs } from '@/components/ui/Tabs'
import { Loader } from '@/components/feedback/Loader'
import { ErrorState } from '@/components/feedback/ErrorState'
import { downloadCsv } from '@/lib/download'
import { formatMoney } from '@/lib/format'
import { reportService } from '../services/reportService'

const tooltipStyle = { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)' }

export default function ReportsPage() {
  const [days, setDays] = useState('30')
  const query = useQuery({ queryKey: ['report', days], queryFn: () => reportService.summary(Number(days)) })
  if (query.isLoading) return <Loader />
  if (query.error || !query.data) return <ErrorState onRetry={() => query.refetch()} />
  const r = query.data
  const exportCsv = () => downloadCsv(`rapport-${days}j.csv`, [
    ['Indicateur', 'Valeur'], ['Période (jours)', r.days], ['Encaissements (FCFA)', r.revenue], ['Créances en cours (FCFA)', r.receivables], ['Taux d’encaissement (%)', r.collectionRate],
    ['Consultations', r.consultations], ['Admissions', r.admissions], ...r.byDoctor.map((d) => [`Consultations — ${d.label}`, d.value]), ...r.byService.map((d) => [`Consultations — ${d.label}`, d.value]),
  ])
  const chart = (title: string, data: { label: string; value: number }[]) => (
    <Card title={title}><div style={{ height: 240 }}><ResponsiveContainer width="100%" height="100%"><BarChart data={data} layout="vertical"><CartesianGrid stroke="var(--border)" strokeDasharray="3 3" /><XAxis type="number" allowDecimals={false} stroke="var(--text-muted)" fontSize={12} /><YAxis type="category" dataKey="label" width={130} stroke="var(--text-muted)" fontSize={12} /><Tooltip contentStyle={tooltipStyle} /><Bar dataKey="value" name="Consultations" fill="var(--chart-1)" radius={[0, 4, 4, 0]} /></BarChart></ResponsiveContainer></div></Card>)
  return (
    <>
      <PageHeader title="Direction et rapports" description="Indicateurs de pilotage. Seuls les services activés dans l’établissement sont pris en compte."
        actions={<><Tabs value={days} onChange={setDays} options={[{ value: '7', label: '7 jours' }, { value: '30', label: '30 jours' }, { value: '365', label: '1 an' }]} /><Button variant="secondary" icon={<Download size={16} />} onClick={exportCsv}>Exporter (CSV)</Button></>} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 16, marginBottom: 20 }}>
        <StatCard label="Encaissements" value={formatMoney(r.revenue)} icon={Coins} />
        <StatCard label="Créances en cours" value={formatMoney(r.receivables)} icon={Wallet} />
        <StatCard label="Taux d’encaissement" value={`${r.collectionRate} %`} icon={TrendingUp} />
        <StatCard label="Consultations" value={r.consultations} icon={Stethoscope} hint={`${r.admissions} admissions`} />
        {r.occupancy && <StatCard label="Occupation des lits" value={`${r.occupancy.used} / ${r.occupancy.total}`} icon={BedDouble} />}
        {r.labOrders !== undefined && <StatCard label="Examens de laboratoire" value={r.labOrders} icon={FlaskConical} />}
        {r.imagingOrders !== undefined && <StatCard label="Examens d’imagerie" value={r.imagingOrders} icon={ScanLine} />}
        {r.emergencies !== undefined && <StatCard label="Passages aux urgences" value={r.emergencies} icon={Siren} />}
        {r.purchases !== undefined && <StatCard label="Achats réceptionnés" value={formatMoney(r.purchases)} icon={Truck} />}
        <StatCard label="Produits sous le seuil" value={r.stockAlerts} icon={PackageX} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: 16 }}>
        {chart('Consultations par médecin', r.byDoctor)}
        {chart('Consultations par service', r.byService)}
      </div>
      {r.byDoctor.length === 0 && <p style={{ marginTop: 16, color: 'var(--text-muted)' }}><Activity size={14} /> Aucune consultation sur cette période.</p>}
    </>
  )
}
