import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight } from 'lucide-react'
import { PAGE_SIZE } from '../../utils/constants'

/**
 * Tabela com ordenação e paginação no cliente (a API não pagina).
 * columns: { key, header, render?(row), sortValue?(row), align?, className? }
 */
export default function DataTable({ columns, rows, rowKey = 'id', pageSize = PAGE_SIZE, initialSort, empty, caption }) {
  const [sort, setSort] = useState(initialSort ?? null) // { key, dir }
  const [page, setPage] = useState(1)

  const sorted = useMemo(() => {
    if (!sort) return rows
    const col = columns.find((c) => c.key === sort.key)
    if (!col?.sortValue) return rows
    const mul = sort.dir === 'asc' ? 1 : -1
    return [...rows].sort((a, b) => {
      const va = col.sortValue(a)
      const vb = col.sortValue(b)
      if (va < vb) return -1 * mul
      if (va > vb) return 1 * mul
      return 0
    })
  }, [rows, sort, columns])

  const pages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const current = Math.min(page, pages)
  const slice = sorted.slice((current - 1) * pageSize, current * pageSize)

  const toggleSort = (col) => {
    if (!col.sortValue) return
    setPage(1)
    setSort((s) => (s?.key === col.key ? { key: col.key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key: col.key, dir: 'asc' }))
  }

  if (rows.length === 0) return empty ?? null

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr className="border-b border-line text-left text-[13px] text-muted">
              {columns.map((c) => {
                const active = sort?.key === c.key
                return (
                  <th key={c.key} scope="col" className={`px-4 py-3 font-semibold ${c.align === 'right' ? 'text-right' : ''} ${c.className ?? ''}`} aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
                    {c.sortValue ? (
                      <button onClick={() => toggleSort(c)} className={`inline-flex items-center gap-1 hover:text-ink ${c.align === 'right' ? 'flex-row-reverse' : ''}`}>
                        {c.header}
                        {active && (sort.dir === 'asc' ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" />)}
                      </button>
                    ) : c.header}
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {slice.map((row) => (
              <tr key={row[rowKey]} className="border-b border-line/70 last:border-0 hover:bg-surface-2/60">
                {columns.map((c) => (
                  <td key={c.key} className={`px-4 py-3 align-middle ${c.align === 'right' ? 'text-right' : ''} ${c.className ?? ''}`}>
                    {c.render ? c.render(row) : row[c.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-between border-t border-line px-4 py-3 text-sm text-muted">
          <span className="num">{(current - 1) * pageSize + 1}–{Math.min(current * pageSize, sorted.length)} de {sorted.length}</span>
          <div className="flex items-center gap-1">
            <button className="rounded-lg p-1.5 hover:bg-surface-2 disabled:opacity-40" disabled={current === 1} onClick={() => setPage(current - 1)} aria-label="Página anterior">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="num px-2">Página {current} de {pages}</span>
            <button className="rounded-lg p-1.5 hover:bg-surface-2 disabled:opacity-40" disabled={current === pages} onClick={() => setPage(current + 1)} aria-label="Próxima página">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
