import { addMonths, monthKey, toCents } from '../../utils/format'

const pad = (n) => String(n).padStart(2, '0')

/**
 * Descobre a qual fatura uma compra pertence (RN047/RN048):
 * compras até o dia de fechamento entram na fatura do próprio mês; depois, na do mês seguinte.
 * Retorna { key: 'YYYY-MM', year, month, closingDate, dueDate }.
 */
export function invoiceOf(dateStr, closingDay, dueDay) {
  const [y, m, d] = dateStr.split('-').map(Number)
  const ref = d > closingDay ? addMonths(y, m, 1) : { year: y, month: m }
  const lastDay = new Date(ref.year, ref.month, 0).getDate()
  const closing = Math.min(closingDay, lastDay)
  // Se o vencimento é depois do fechamento, vence no mesmo mês; senão, no mês seguinte.
  const dueRef = dueDay > closingDay ? ref : addMonths(ref.year, ref.month, 1)
  const dueLast = new Date(dueRef.year, dueRef.month, 0).getDate()
  return {
    key: `${ref.year}-${pad(ref.month)}`,
    year: ref.year,
    month: ref.month,
    closingDate: `${ref.year}-${pad(ref.month)}-${pad(closing)}`,
    dueDate: `${dueRef.year}-${pad(dueRef.month)}-${pad(Math.min(dueDay, dueLast))}`,
  }
}

/** Agrupa lançamentos do cartão por fatura. */
export function groupInvoices(transactions, card) {
  const map = new Map()
  for (const t of transactions) {
    if (t.status === 'cancelled') continue
    const inv = invoiceOf(t.transactionDate, card.closingDay, card.dueDay)
    const g = map.get(inv.key) ?? { ...inv, items: [], totalCents: 0, openCents: 0 }
    g.items.push(t)
    const c = toCents(t.amount)
    g.totalCents += c
    if (t.status !== 'paid') g.openCents += c
    map.set(inv.key, g)
  }
  return [...map.values()]
    .map((g) => ({ ...g, paid: g.openCents === 0 }))
    .sort((a, b) => b.key.localeCompare(a.key))
}

/** Remove o sufixo " (2/6)" que o backend acrescenta às parcelas. */
export const baseDescription = (d) => d.replace(/\s\(\d+\/\d+\)$/, '')

export { monthKey }
