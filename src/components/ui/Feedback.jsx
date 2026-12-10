import { AlertTriangle, Inbox, Loader2 } from 'lucide-react'
import Button from './Button'

export function Spinner({ className = '' }) {
  return <Loader2 className={`h-5 w-5 animate-spin text-muted ${className}`} aria-label="Carregando" />
}

export function PageLoader({ label = 'Carregando…' }) {
  return (
    <div className="flex min-h-[40vh] items-center justify-center gap-3 text-muted" role="status">
      <Spinner />
      <span className="text-sm">{label}</span>
    </div>
  )
}

export function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div className="flex flex-col items-center px-4 py-12 text-center">
      <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-surface-2 text-muted">
        <Icon className="h-6 w-6" aria-hidden />
      </span>
      <p className="font-semibold">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-expense/30 bg-expense-soft px-4 py-8 text-center" role="alert">
      <AlertTriangle className="mb-2 h-6 w-6 text-expense" aria-hidden />
      <p className="text-sm font-medium">{message}</p>
      {onRetry && <Button variant="secondary" size="sm" className="mt-3" onClick={onRetry}>Tentar de novo</Button>}
    </div>
  )
}

const TONES = {
  neutral: 'bg-surface-2 text-muted',
  income: 'bg-income-soft text-income',
  expense: 'bg-expense-soft text-expense',
  warn: 'bg-warn-soft text-warn',
  primary: 'bg-primary-soft text-primary',
}
export function Badge({ tone = 'neutral', children, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[tone]} ${className}`}>
      {children}
    </span>
  )
}

export function ProgressBar({ percent, tone = 'primary', label }) {
  const p = Math.max(0, Math.min(100, percent))
  const colors = { primary: 'bg-primary', income: 'bg-income', expense: 'bg-expense', warn: 'bg-warn' }
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={Math.round(p)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className={`h-full rounded-full transition-[width] duration-500 ${colors[tone]}`} style={{ width: `${p}%` }} />
    </div>
  )
}

export function Card({ children, className = '', as: Tag = 'section', ...rest }) {
  return (
    <Tag className={`rounded-2xl border border-line bg-surface ${className}`} {...rest}>
      {children}
    </Tag>
  )
}

export function ColorDot({ color, className = '' }) {
  return <span className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${className}`} style={{ background: color || '#94a3b8' }} aria-hidden />
}
