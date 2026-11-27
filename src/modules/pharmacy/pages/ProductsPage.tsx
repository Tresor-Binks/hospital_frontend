import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { PackagePlus, PackageSearch } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { DataTable, type Column, type TableFilter } from '@/components/data/DataTable'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { RequirePermission } from '@/core/auth/RequirePermission'
import { useAction } from '@/core/api/useAction'
import { useNewParam } from '@/lib/useNewParam'
import { NewProductForm, StockEntryForm } from '../components/ProductForms'
import type { Product } from '@/core/types'
import { formatDate, formatMoney } from '@/lib/format'
import { pharmacyService, stockLevel } from '../services/pharmacyService'

const daysUntil = (iso: string) => Math.round((new Date(iso).getTime() - Date.now()) / 86_400_000)

const buildColumns = (onMove: (p: Product) => void): Column<Product>[] => [
  { key: 'code', header: 'Code', sortValue: (p) => p.code },
  { key: 'name', header: 'Produit', sortValue: (p) => p.name, render: (p) => <strong>{p.name}</strong> },
  { key: 'category', header: 'Catégorie' },
  { key: 'stockQuantity', header: 'Stock', align: 'right', sortValue: (p) => p.stockQuantity, render: (p) => `${p.stockQuantity} ${p.unit}` },
  {
    key: 'level', header: 'Niveau',
    render: (p) => {
      const level = stockLevel(p)
      return level === 'out' ? <Badge tone="danger">Rupture</Badge> : level === 'low' ? <Badge tone="warning">Stock bas</Badge> : <Badge tone="success">Suffisant</Badge>
    },
  },
  { key: 'unitPrice', header: 'Prix unitaire', align: 'right', render: (p) => formatMoney(p.unitPrice) },
  {
    key: 'expiryDate', header: 'Péremption', sortValue: (p) => p.expiryDate,
    render: (p) => (daysUntil(p.expiryDate) <= 60 ? <Badge tone="warning">{formatDate(p.expiryDate)}</Badge> : formatDate(p.expiryDate)),
  },
  {
    key: 'actions', header: '', align: 'right',
    render: (p) => <RequirePermission permission="pharmacy:manage"><Button variant="secondary" icon={<PackageSearch size={15} />} onClick={() => onMove(p)}>Mouvement</Button></RequirePermission>,
  },
]

const filters: TableFilter<Product>[] = [
  { key: 'level', label: 'Niveau', options: [{ value: 'out', label: 'Rupture' }, { value: 'low', label: 'Stock bas' }, { value: 'ok', label: 'Suffisant' }], matches: (p, v) => stockLevel(p) === v },
  { key: 'expiry', label: 'Péremption', options: [{ value: 'soon', label: 'Dans moins de 60 jours' }], matches: (p) => daysUntil(p.expiryDate) <= 60 },
]

export default function ProductsPage() {
  const query = useQuery({ queryKey: ['products'], queryFn: pharmacyService.listProducts })
  const [creating, setCreating] = useNewParam()
  const [moving, setMoving] = useState<Product | null>(null)
  const create = useAction(pharmacyService.createProduct, { success: 'Produit créé', onSuccess: () => setCreating(false) })
  const record = useAction(pharmacyService.recordStock, { success: 'Mouvement de stock enregistré', onSuccess: () => setMoving(null) })
  return (
    <>
      <PageHeader
        title="Produits et stock" description="Produits pharmaceutiques et consommables."
        actions={<RequirePermission permission="pharmacy:manage"><Button icon={<PackagePlus size={16} />} onClick={() => setCreating(true)}>Nouveau produit</Button></RequirePermission>}
      />
      <DataTable
        data={query.data} columns={buildColumns(setMoving)} rowKey={(p) => p.id}
        loading={query.isLoading} error={query.error} onRetry={() => query.refetch()}
        searchText={(p) => `${p.name} ${p.code} ${p.category}`} searchPlaceholder="Produit, code, catégorie…" filters={filters}
      />
      <Modal open={creating} title="Nouveau produit" onClose={() => setCreating(false)}>
        <NewProductForm busy={create.isPending} onCancel={() => setCreating(false)} onSubmit={(v) => create.mutate(v)} />
      </Modal>
      <Modal open={!!moving} title={moving ? `Mouvement : ${moving.name}` : ''} onClose={() => setMoving(null)}>
        {moving && <StockEntryForm product={moving} busy={record.isPending} onCancel={() => setMoving(null)} onSubmit={(v) => record.mutate(v)} />}
      </Modal>
    </>
  )
}
