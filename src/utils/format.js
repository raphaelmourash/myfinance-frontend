// Utilitários de moeda e datas.
// A API devolve valores monetários como string decimal ("1234.50").
// Somas são feitas em centavos (inteiros) para evitar erros de ponto flutuante.

export const MONTHS_PT = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
]
export const MONTHS_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

export function toCents(value) {
  const n = Number(value ?? 0)
  return Number.isFinite(n) ? Math.round(n * 100) : 0
}
export const fromCents = (cents) => (cents / 100).toFixed(2)

const brlFormatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
export const brl = (value) => brlFormatter.format(Number(value ?? 0))
export const brlCents = (cents) => brlFormatter.format((cents ?? 0) / 100)
const compactFormatter = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })
export const brlCompact = (value) => `R$ ${compactFormatter.format(Number(value ?? 0))}`

const pad = (n) => String(n).padStart(2, '0')

export function localDate(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
export const todayStr = () => localDate(new Date())

/** "2026-12-09" -> "09/12/2026" (sem passar por Date, evitando bugs de fuso horário). */
export function fmtDate(str) {
  if (!str) return '—'
  const [y, m, d] = String(str).slice(0, 10).split('-')
  return `${d}/${m}/${y}`
}
export function fmtDateTime(str) {
  if (!str) return '—'
  return new Date(str).toLocaleDateString('pt-BR')
}

export function monthBounds(year, month) {
  const last = new Date(year, month, 0).getDate()
  return { startDate: `${year}-${pad(month)}-01`, endDate: `${year}-${pad(month)}-${pad(last)}` }
}

/** Soma `n` meses (pode ser negativo) a { year, month }. */
export function addMonths(year, month, n) {
  const idx = year * 12 + (month - 1) + n
  return { year: Math.floor(idx / 12), month: (idx % 12) + 1 }
}

export const monthLabel = (year, month) => `${MONTHS_PT[month - 1]} de ${year}`
export const monthKey = (dateStr) => String(dateStr).slice(0, 7)

/** Soma meses a uma data YYYY-MM-DD respeitando o último dia do mês. */
export function addMonthsToDate(dateStr, n) {
  const [y, m, d] = dateStr.split('-').map(Number)
  const t = addMonths(y, m, n)
  const last = new Date(t.year, t.month, 0).getDate()
  return `${t.year}-${pad(t.month)}-${pad(Math.min(d, last))}`
}

export function addDaysToDate(dateStr, n) {
  const [y, m, d] = dateStr.split('-').map(Number)
  return localDate(new Date(y, m - 1, d + n))
}

/** Status "efetivo": pendente com data anterior a hoje vira "overdue" (RN037). */
export function effectiveStatus(tx) {
  if (tx.status === 'pending' && tx.transactionDate < todayStr()) return 'overdue'
  return tx.status
}

export function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n))
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
