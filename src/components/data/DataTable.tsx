import { useMemo, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, Search } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Loader } from '@/components/feedback/Loader'
import { ErrorState } from '@/components/feedback/ErrorState'
import { EmptyState } from '@/components/feedback/EmptyState'
import { fr } from '@/core/i18n/fr'
import styles from './data.module.css'

export interface Column<T> {
  key: string
  header: string
  render?: (row: T) => ReactNode
  /** Valeur utilisée pour le tri. Sans elle, la colonne n'est pas triable. */
  sortValue?: (row: T) => string | number
  align?: 'right'
}

export interface TableFilter<T> {
  key: string
  label: string
  options: { value: string; label: string }[]
  matches: (row: T, value: string) => boolean
}

interface DataTableProps<T> {
  data?: T[]
  columns: Column<T>[]
  rowKey: (row: T) => string
  loading?: boolean
  error?: unknown
  onRetry?: () => void
  /** Texte sur lequel porte la recherche. */
  searchText?: (row: T) => string
  searchPlaceholder?: string
  filters?: TableFilter<T>[]
  toolbar?: ReactNode
  pageSize?: number
  emptyTitle?: string
  emptyHint?: string
  onRowClick?: (row: T) => void
}

export function DataTable<T>({
  data, columns, rowKey, loading, error, onRetry, searchText, searchPlaceholder = fr.common.search,
  filters = [], toolbar, pageSize = 8, emptyTitle = fr.common.noResult, emptyHint = fr.common.noResultHint, onRowClick,
}: DataTableProps<T>) {
  const [query, setQuery] = useState('')
  const [filterValues, setFilterValues] = useState<Record<string, string>>({})
  const [sort, setSort] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(null)
  const [page, setPage] = useState(1)

  const rows = useMemo(() => {
    let result = data ?? []
    const q = query.trim().toLowerCase()
    if (q && searchText) result = result.filter((r) => searchText(r).toLowerCase().includes(q))
    for (const f of filters) {
      const v = filterValues[f.key]
      if (v) result = result.filter((r) => f.matches(r, v))
    }
    if (sort) {
      const col = columns.find((c) => c.key === sort.key)
      if (col?.sortValue) {
        const get = col.sortValue
        result = [...result].sort((a, b) => {
          const x = get(a), y = get(b)
          const cmp = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'fr')
          return sort.dir === 'asc' ? cmp : -cmp
        })
      }
    }
    return result
  }, [data, query, searchText, filters, filterValues, sort, columns])

  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const pageRows = rows.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  const toggleSort = (key: string) => {
    setSort((s) => (s?.key === key ? (s.dir === 'asc' ? { key, dir: 'desc' } : null) : { key, dir: 'asc' }))
  }

  let body: ReactNode
  if (loading) body = <Loader />
  else if (error) body = <ErrorState message={error instanceof Error ? error.message : undefined} onRetry={onRetry} />
  else if (rows.length === 0) body = <EmptyState title={emptyTitle} hint={emptyHint} />
  else {
    body = (
      <div className={styles.scroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key} className={c.align === 'right' ? styles.right : undefined}>
                  {c.sortValue ? (
                    <button className={styles.sortBtn} onClick={() => toggleSort(c.key)}>
                      {c.header}
                      {sort?.key === c.key && (sort.dir === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}
                    </button>
                  ) : c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.map((row) => (
              <tr key={rowKey(row)} className={onRowClick ? styles.rowClickable : undefined} onClick={() => onRowClick?.(row)}>
                {columns.map((c) => (
                  <td key={c.key} className={c.align === 'right' ? styles.right : undefined}>
                    {c.render ? c.render(row) : String((row as Record<string, unknown>)[c.key] ?? '')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  const showToolbar = searchText || filters.length > 0 || toolbar
  return (
    <div className={styles.wrapper}>
      {showToolbar && (
        <div className={styles.toolbar}>
          {searchText && (
            <div className={styles.search}>
              <Search size={16} />
              <input
                className={styles.searchInput}
                type="search"
                placeholder={searchPlaceholder}
                value={query}
                onChange={(e) => { setQuery(e.target.value); setPage(1) }}
              />
            </div>
          )}
          {filters.map((f) => (
            <select
              key={f.key}
              className={styles.select}
              aria-label={f.label}
              value={filterValues[f.key] ?? ''}
              onChange={(e) => { setFilterValues((v) => ({ ...v, [f.key]: e.target.value })); setPage(1) }}
            >
              <option value="">{f.label} : {fr.common.all.toLowerCase()}</option>
              {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          ))}
          <span className={styles.spacer} />
          {toolbar}
        </div>
      )}
      {body}
      {!loading && !error && rows.length > 0 && (
        <div className={styles.footer}>
          <span>{rows.length} résultat{rows.length > 1 ? 's' : ''}</span>
          <div className={styles.pager}>
            <Button variant="secondary" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>{fr.common.previous}</Button>
            <span>Page {currentPage} / {pageCount}</span>
            <Button variant="secondary" disabled={currentPage >= pageCount} onClick={() => setPage(currentPage + 1)}>{fr.common.next}</Button>
          </div>
        </div>
      )}
    </div>
  )
}
