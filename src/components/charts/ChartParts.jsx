import { useState } from 'react'
import { Table2, BarChart3 } from 'lucide-react'
import { Card } from '../ui'

/** Cartão de gráfico com alternância "gráfico / tabela" (acessibilidade e leitura exata). */
export function ChartCard({ title, subtitle, legend, table, children, className = '' }) {
  const [asTable, setAsTable] = useState(false)
  return (
    <Card className={`flex flex-col p-5 ${className}`}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold">{title}</h2>
          {subtitle && <p className="text-[13px] text-muted">{subtitle}</p>}
        </div>
        {table && (
          <button
            onClick={() => setAsTable((v) => !v)}
            className="no-print inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-muted hover:bg-surface-2 hover:text-ink"
            aria-pressed={asTable}
          >
            {asTable ? <BarChart3 className="h-3.5 w-3.5" aria-hidden /> : <Table2 className="h-3.5 w-3.5" aria-hidden />}
            {asTable ? 'Ver gráfico' : 'Ver tabela'}
          </button>
        )}
      </div>
      {legend && !asTable && <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px]">{legend}</div>}
      {asTable && table ? (
        <div className="max-h-72 overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-[13px] text-muted">
                {table.columns.map((c, i) => <th key={c} className={`px-2 py-2 font-semibold ${i ? 'text-right' : ''}`}>{c}</th>)}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((r) => (
                <tr key={r[0]} className="border-b border-line/60 last:border-0">
                  {r.map((cell, i) => <td key={i} className={`num px-2 py-2 ${i ? 'text-right' : ''}`}>{cell}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="min-h-0 flex-1">{children}</div>
      )}
    </Card>
  )
}

export function LegendItem({ color, label }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-muted">
      <span className="h-2.5 w-2.5 rounded-sm" style={{ background: color }} aria-hidden />
      {label}
    </span>
  )
}

/** Tooltip no padrão do tema. `format` formata cada valor. */
export function ChartTooltip({ active, payload, label, format, labelFormat }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 text-sm shadow-lg">
      <p className="mb-1 font-semibold">{labelFormat ? labelFormat(label, payload) : label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="flex items-center justify-between gap-6">
          <span className="inline-flex items-center gap-1.5 text-muted">
            <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.fill || p.stroke }} aria-hidden />
            {p.name}
          </span>
          <span className="num font-semibold">{format(p.value)}</span>
        </p>
      ))}
    </div>
  )
}
