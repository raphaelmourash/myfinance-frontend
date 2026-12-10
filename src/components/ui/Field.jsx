import { useId } from 'react'

export const inputCls =
  'h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink placeholder:text-muted/70 transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-muted'

export function Field({ label, error, hint, children, className = '', htmlFor }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={htmlFor} className="mb-1.5 block text-[13px] font-semibold text-ink">
          {label}
        </label>
      )}
      {children}
      {hint && !error && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {error && <p className="mt-1 text-xs font-medium text-expense" role="alert">{error}</p>}
    </div>
  )
}

export function Input({ label, error, hint, className = '', wrapperClassName = '', id, ...rest }) {
  const auto = useId()
  const inputId = id || auto
  return (
    <Field label={label} error={error} hint={hint} htmlFor={inputId} className={wrapperClassName}>
      <input id={inputId} aria-invalid={Boolean(error)} className={`${inputCls} ${error ? 'border-expense' : ''} ${className}`} {...rest} />
    </Field>
  )
}

export function Select({ label, error, hint, children, className = '', wrapperClassName = '', id, ...rest }) {
  const auto = useId()
  const selectId = id || auto
  return (
    <Field label={label} error={error} hint={hint} htmlFor={selectId} className={wrapperClassName}>
      <select id={selectId} aria-invalid={Boolean(error)} className={`${inputCls} ${error ? 'border-expense' : ''} ${className}`} {...rest}>
        {children}
      </select>
    </Field>
  )
}

export function Textarea({ label, error, hint, className = '', wrapperClassName = '', id, ...rest }) {
  const auto = useId()
  const areaId = id || auto
  return (
    <Field label={label} error={error} hint={hint} htmlFor={areaId} className={wrapperClassName}>
      <textarea id={areaId} rows={3} className={`${inputCls} h-auto py-2 ${className}`} {...rest} />
    </Field>
  )
}

/**
 * Campo de valor em reais. Digita-se apenas números: "1234" vira "12,34".
 * `value` e `onChange` trabalham com string decimal ("12.34") ou "" quando vazio.
 */
export function MoneyInput({ label, error, hint, value, onChange, wrapperClassName = '', id, placeholder = '0,00', ...rest }) {
  const auto = useId()
  const inputId = id || auto
  const cents = value === '' || value == null ? null : Math.round(Number(value) * 100)
  const display = cents == null ? '' : (cents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

  const handle = (e) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 12)
    onChange(digits ? (Number(digits) / 100).toFixed(2) : '')
  }

  return (
    <Field label={label} error={error} hint={hint} htmlFor={inputId} className={wrapperClassName}>
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">R$</span>
        <input
          id={inputId}
          inputMode="numeric"
          autoComplete="off"
          value={display}
          onChange={handle}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          className={`${inputCls} num pl-9 text-right ${error ? 'border-expense' : ''}`}
          {...rest}
        />
      </div>
    </Field>
  )
}

export function Checkbox({ label, className = '', ...rest }) {
  return (
    <label className={`inline-flex cursor-pointer items-center gap-2 text-sm ${className}`}>
      <input type="checkbox" className="h-4 w-4 rounded border-line accent-[var(--primary)]" {...rest} />
      {label}
    </label>
  )
}
