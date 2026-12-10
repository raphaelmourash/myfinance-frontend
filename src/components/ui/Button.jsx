import { Loader2 } from 'lucide-react'

const VARIANTS = {
  primary: 'bg-primary text-white hover:brightness-110 dark:text-[#0a1122]',
  brand: 'bg-brand text-brand-ink hover:brightness-125',
  secondary: 'bg-surface text-ink border border-line hover:bg-surface-2',
  danger: 'bg-expense text-white hover:brightness-110 dark:text-[#0a1122]',
  ghost: 'text-muted hover:text-ink hover:bg-surface-2',
}
const SIZES = {
  sm: 'h-8 px-3 text-[13px] gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2',
}

export default function Button({ variant = 'primary', size = 'md', loading = false, icon: Icon, className = '', children, disabled, type = 'button', ...rest }) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center rounded-lg font-semibold transition disabled:cursor-not-allowed disabled:opacity-55 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : Icon ? <Icon className="h-4 w-4" aria-hidden /> : null}
      {children}
    </button>
  )
}

export function IconButton({ icon: Icon, label, tone = 'default', className = '', ...rest }) {
  const tones = {
    default: 'text-muted hover:text-ink hover:bg-surface-2',
    danger: 'text-muted hover:text-expense hover:bg-expense-soft',
    success: 'text-muted hover:text-income hover:bg-income-soft',
  }
  return (
    <button type="button" aria-label={label} title={label} className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition disabled:opacity-40 ${tones[tone]} ${className}`} {...rest}>
      <Icon className="h-4 w-4" aria-hidden />
    </button>
  )
}
