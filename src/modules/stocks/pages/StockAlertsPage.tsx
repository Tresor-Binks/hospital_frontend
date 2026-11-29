import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { AlertTriangle, CalendarX, PackageX } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataTable, type Column } from '@/components/data/DataTable'
import { StatCard } from '@/components/data/StatCard'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { RequirePermission } from '@/core/auth/RequirePermission'
import { useModules } from '@/core/modules/ModulesContext'
import type { Product } from '@/core/types'
import { formatDate } from '@/lib/format'
import { daysUntil, stockLevel, stockService } from '../services/stockService'

export default function StockAlertsPage() {
  const { isEnabled } = useModules()
  const query = useQuery({ queryKey: ['products'], queryFn: stockService.listProducts })
  const all = query.data ?? []
  const alerts = all.filter((p) => stockLevel(p) !== 'ok' || daysUntil(p.expiryDate) <= 60)

  const columns: Column<Product>[] = [
    { key: 'name', header: 'Produit', render: (p) => <strong>{p.name}</strong> },
    { key: 'stock', header: 'Stock / seuil', render: (p) => `${p.stockQuantity} / ${p.minimumThreshold} ${p.unit}` },
    { key: 'issues', header: 'Alerte', render: (p) => (
      <span style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap' }}>
        {stockLevel(p) === 'out' && <Badge tone="danger">Rupture</Badge>}
        {stockLevel(p) === 'low' && <Badge tone="warning">Stock bas</Badge>}
        {daysUntil(p.expiryDate) <= 60 && <Badge tone="warning">Expire le {formatDate(p.expiryDate)}</Badge>}
      </span>) },
    { key: 'actions', header: '', align: 'right', render: () => isEnabled('procurement') && (
      <RequirePermission permission="procurement:manage"><Link to="/achats?new=1"><Button variant="secondary">Commander</Button></Link></RequirePermission>) },
  ]
  return (
    <>
      <PageHeader title="Alertes de stock" description="Produits en rupture, sous le seuil ou proches de la péremption." />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 20 }}>
        <StatCard label="Ruptures" value={all.filter((p) => stockLevel(p) === 'out').length} icon={PackageX} />
        <StatCard label="Sous le seuil" value={all.filter((p) => stockLevel(p) === 'low').length} icon={AlertTriangle} />
        <StatCard label="Péremption < 60 jours" value={all.filter((p) => daysUntil(p.expiryDate) <= 60).length} icon={CalendarX} />
      </div>
      <DataTable data={alerts} columns={columns} rowKey={(p) => p.id} loading={query.isLoading} error={query.error} onRetry={() => query.refetch()} emptyTitle="Aucune alerte" emptyHint="Tous les stocks sont suffisants." />
    </>
  )
}
