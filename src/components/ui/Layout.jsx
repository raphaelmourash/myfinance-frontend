import { ChevronLeft, ChevronRight } from 'lucide-react'
import { MONTHS_PT, addMonths } from '../../utils/format'
import { Card } from './Feedback'

export function PageHeader({ title, description, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function MonthPicker({ year, month, onChange }) {
  const go = (n) => onChange(addMonths(year, month, n))
  return (
    <div className="inline-flex items-center rounded-lg border border-line bg-surface">
      <button onClick={() => go(-1)} className="rounded-l-lg p-2 text-muted hover:bg-surface-2 hover:text-ink" aria-label="Mês anterior">
        <ChevronLeft className="h-4 w-4" />
      </button>
      <span className="num min-w-[9.5rem] px-2 text-center text-sm font-semibold" aria-live="polite">
        {MONTHS_PT[month - 1]} {year}
      </span>
      <button onClick={() => go(1)} className="rounded-r-lg p-2 text-muted hover:bg-surface-2 hover:text-ink" aria-label="Próximo mês">
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  )
}

/** Indicador numérico. `tone` colore apenas o valor, nunca o rótulo. */
export function StatCard({ label, value, icon: Icon, tone = 'default', hint }) {
  const tones = { default: 'text-ink', income: 'text-income', expense: 'text-expense', warn: 'text-warn', primary: 'text-primary' }
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-2 text-[13px] font-medium text-muted">
        <span>{label}</span>
        {Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden />}
      </div>
      <p className={`num mt-2 font-display text-2xl font-bold ${tones[tone]}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </Card>
  )
}

export function FilterBar({ children }) {
  return <div className="no-print mb-4 grid gap-3 rounded-2xl border border-line bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4">{children}</div>
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="no-print mb-5 flex gap-1 overflow-x-auto rounded-xl border border-line bg-surface p-1" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.value}
          role="tab"
          aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition ${value === t.value ? 'bg-brand text-brand-ink' : 'text-muted hover:text-ink'}`}
        >
          {t.label}
        </button>
      ))}
    </div>
  )
}
