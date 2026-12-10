import { useMemo } from 'react'
import { useFetch } from '../../hooks/useFetch'
import { budgetsApi, dashboardApi, goalsApi, transactionsApi } from '../../services/api'
import { MONTHS_SHORT, MONTHS_PT, addMonths, effectiveStatus, fromCents, monthBounds, monthKey, toCents } from '../../utils/format'

const label = ({ year, month }) => `${MONTHS_SHORT[month - 1]}/${String(year).slice(2)}`

/**
 * Reúne tudo que o dashboard precisa para o mês escolhido.
 * A API entrega o resumo do mês; as séries mensais (gráficos) são calculadas aqui
 * a partir dos lançamentos dos últimos 12 meses.
 */
export function useDashboardData(year, month) {
  const { startDate, endDate } = monthBounds(year, month)
  const first = addMonths(year, month, -11)
  const windowStart = monthBounds(first.year, first.month).startDate

  const { data, loading, error, reload } = useFetch(async () => {
    const [summary, txs, goals, budgets] = await Promise.all([
      dashboardApi.summary({ startDate, endDate }),
      transactionsApi.list({ startDate: windowStart }),
      goalsApi.list(),
      budgetsApi.list({ month, year }),
    ])
    return { summary, txs, goals, budgets }
  }, [year, month])

  const derived = useMemo(() => {
    if (!data) return null
    const { summary, txs, goals, budgets } = data
    const live = txs.filter((t) => t.status !== 'cancelled')

    // ----- séries por mês (12 meses terminando no selecionado)
    const months = Array.from({ length: 12 }, (_, i) => addMonths(year, month, i - 11))
    const byMonth = new Map(months.map((m) => [`${m.year}-${String(m.month).padStart(2, '0')}`, { income: 0, expense: 0, net: 0 }]))
    for (const t of live) {
      if (t.status !== 'paid') continue
      const bucket = byMonth.get(monthKey(t.transactionDate))
      if (!bucket) continue
      const c = toCents(t.amount)
      if (t.type === 'income') { bucket.income += c; bucket.net += c }
      if (t.type === 'expense') { bucket.expense += c; bucket.net -= c }
    }
    const series = months.map((m) => {
      const b = byMonth.get(`${m.year}-${String(m.month).padStart(2, '0')}`)
      return { label: label(m), income: b.income / 100, expense: b.expense / 100 }
    })

    // ----- evolução do saldo: parte do saldo atual e desfaz os movimentos efetivados posteriores a cada mês
    const current = toCents(summary.positions.accountsBalance)
    const paidTx = live.filter((t) => t.status === 'paid' && (t.type === 'income' || t.type === 'expense'))
    const balanceSeries = months.slice(-6).map((m) => {
      const end = monthBounds(m.year, m.month).endDate
      let after = 0
      for (const t of paidTx) {
        if (t.transactionDate > end) after += t.type === 'income' ? toCents(t.amount) : -toCents(t.amount)
      }
      return { label: label(m), balance: (current - after) / 100 }
    })

    // ----- categorias (top 7 + "Outras")
    const cats = summary.byCategory.expenses.map((c) => ({ name: c.name, value: Number(c.total) }))
    const top = cats.slice(0, 7)
    const rest = cats.slice(7).reduce((s, c) => s + toCents(c.value), 0)
    if (rest > 0) top.push({ name: 'Outras', value: rest / 100 })

    // ----- indicadores do mês
    const inMonth = live.filter((t) => t.transactionDate >= startDate && t.transactionDate <= endDate && t.type !== 'transfer')
    const t = summary.totals
    const kpis = {
      balance: summary.positions.accountsBalance,
      net: t.netCashFlow,
      paidIncome: t.paidIncome,
      paidExpense: t.paidExpense,
      pendingIncome: t.pendingIncome,
      pendingExpense: t.pendingExpense,
      totalIncome: fromCents(toCents(t.paidIncome) + toCents(t.pendingIncome)),
      totalExpense: fromCents(toCents(t.paidExpense) + toCents(t.pendingExpense)),
      count: inMonth.length,
      cardAvailable: summary.positions.creditCardAvailableLimit,
    }

    // ----- listas
    const recent = live.filter((x) => x.status === 'paid').slice(0, 6) // a API já ordena por data desc
    const upcoming = live
      .filter((x) => x.status === 'pending' && x.type === 'expense')
      .sort((a, b) => a.transactionDate.localeCompare(b.transactionDate))
      .slice(0, 5)
      .map((x) => ({ ...x, effective: effectiveStatus(x) }))
    const activeGoals = goals.filter((g) => g.status === 'active').slice(0, 4)
    const alerts = budgets.filter((b) => b.alert80 || b.exceeded).sort((a, b) => b.usagePercent - a.usagePercent)

    return { series, balanceSeries, categories: top, kpis, recent, upcoming, activeGoals, alerts, monthText: `${MONTHS_PT[month - 1].toLowerCase()} de ${year}` }
  }, [data, year, month, startDate, endDate])

  return { loading, error, reload, ...derived }
}
