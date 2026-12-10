import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, ArrowDownRight, ArrowUpRight, CalendarClock, Hash, Target, Wallet } from 'lucide-react'
import { Badge, Card, EmptyState, ErrorState, MonthPicker, PageHeader, PageLoader, ProgressBar, StatCard } from '../../components/ui'
import { BalanceChart, CategoryBarsChart, ExpenseTrendChart, IncomeExpenseChart } from '../../components/charts/DashboardCharts'
import { useAuth } from '../../contexts/AuthContext'
import { brl, fmtDate } from '../../utils/format'
import { useDashboardData } from './useDashboardData'

function SectionCard({ title, icon: Icon, to, linkLabel, children }) {
  return (
    <Card className="flex flex-col p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold">
          <Icon className="h-4 w-4 text-muted" aria-hidden /> {title}
        </h2>
        {to && <Link to={to} className="shrink-0 whitespace-nowrap text-[13px] font-semibold text-primary hover:underline">{linkLabel}</Link>}
      </div>
      {children}
    </Card>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const now = new Date()
  const [period, setPeriod] = useState({ year: now.getFullYear(), month: now.getMonth() + 1 })
  const d = useDashboardData(period.year, period.month)
  const firstName = user.name.trim().split(/\s+/)[0]

  const header = (
    <PageHeader
      title={`Olá, ${firstName}`}
      description="Um resumo do mês: o que entrou, o que saiu e o que ainda vem pela frente."
      actions={<MonthPicker {...period} onChange={setPeriod} />}
    />
  )

  if (d.loading && !d.kpis) return <>{header}<PageLoader label="Montando seu painel…" /></>
  if (d.error) return <>{header}<ErrorState message={d.error} onRetry={d.reload} /></>
  if (!d.kpis) return header

  const { kpis } = d
  const net = Number(kpis.net)

  return (
    <div className={d.loading ? 'opacity-70 transition-opacity' : ''}>
      {header}

      {/* Destaque: saldo e resultado do mês */}
      <section className="mb-4 grid gap-4 rounded-3xl bg-brand p-6 text-brand-ink sm:p-8 lg:grid-cols-[1.2fr_1fr]" aria-label="Saldo e resultado">
        <div>
          <p className="inline-flex items-center gap-2 text-sm text-white/65"><Wallet className="h-4 w-4" aria-hidden /> Saldo total das contas</p>
          <p className="num mt-1 font-display text-4xl font-extrabold sm:text-5xl">{brl(kpis.balance)}</p>
          <p className="mt-2 text-sm text-white/60">Saldo inicial das contas mais as movimentações efetivadas.</p>
        </div>
        <div className="rounded-2xl bg-white/10 p-5">
          <p className="text-sm text-white/65">Resultado de {d.monthText}</p>
          <p className={`num mt-1 font-display text-3xl font-extrabold ${net < 0 ? 'text-[#ff9b9b]' : 'text-[#5eea9a]'}`}>
            {net > 0 ? '+' : ''}{brl(kpis.net)}
          </p>
          <p className="mt-2 text-sm text-white/60">Receitas recebidas menos despesas pagas.</p>
        </div>
      </section>

      <section className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Indicadores do mês">
        <StatCard label="Receitas do mês" value={brl(kpis.totalIncome)} icon={ArrowUpRight} tone="income" hint="Recebidas + pendentes" />
        <StatCard label="Receitas recebidas" value={brl(kpis.paidIncome)} tone="income" hint={`Pendentes: ${brl(kpis.pendingIncome)}`} />
        <StatCard label="Despesas do mês" value={brl(kpis.totalExpense)} icon={ArrowDownRight} tone="expense" hint="Pagas + pendentes" />
        <StatCard label="Despesas pagas" value={brl(kpis.paidExpense)} tone="expense" />
        <StatCard label="Despesas pendentes" value={brl(kpis.pendingExpense)} tone="warn" hint="Ainda não saíram da conta" />
        <StatCard label="Lançamentos no mês" value={String(kpis.count)} icon={Hash} />
        <StatCard label="Limite disponível nos cartões" value={brl(kpis.cardAvailable)} />
        <StatCard label="Receitas pendentes" value={brl(kpis.pendingIncome)} tone="warn" />
      </section>

      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <IncomeExpenseChart data={d.series.slice(-6)} />
        <CategoryBarsChart data={d.categories} monthText={d.monthText} />
        <BalanceChart data={d.balanceSeries} />
        <ExpenseTrendChart data={d.series} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="Últimas movimentações" icon={Hash} to="/app/despesas" linkLabel="Ver despesas">
          {d.recent.length === 0 ? (
            <EmptyState title="Nada efetivado ainda" description="Quando você pagar ou receber algo, aparece aqui." />
          ) : (
            <ul className="divide-y divide-line">
              {d.recent.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{t.description}</p>
                    <p className="num text-xs text-muted">{fmtDate(t.transactionDate)} · {t.category?.name ?? (t.type === 'transfer' ? 'Transferência' : '—')}</p>
                  </div>
                  <span className={`num shrink-0 text-sm font-semibold ${t.type === 'income' ? 'text-income' : t.type === 'expense' ? 'text-expense' : 'text-muted'}`}>
                    {t.type === 'income' ? '+' : t.type === 'expense' ? '−' : ''} {brl(t.amount)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard title="Próximas contas a vencer" icon={CalendarClock} to="/app/despesas" linkLabel="Ver todas">
          {d.upcoming.length === 0 ? (
            <EmptyState title="Nenhuma conta pendente" description="Você está em dia com suas despesas." />
          ) : (
            <ul className="divide-y divide-line">
              {d.upcoming.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{t.description}</p>
                    <p className="num text-xs text-muted">Vence em {fmtDate(t.transactionDate)}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {t.effective === 'overdue' && <Badge tone="expense">Vencida</Badge>}
                    <span className="num text-sm font-semibold">{brl(t.amount)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard title="Metas em andamento" icon={Target} to="/app/metas" linkLabel="Ver metas">
          {d.activeGoals.length === 0 ? (
            <EmptyState title="Nenhuma meta ativa" description="Crie uma meta para acompanhar quanto falta." />
          ) : (
            <ul className="space-y-4">
              {d.activeGoals.map((g) => (
                <li key={g.id}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
                    <span className="truncate font-medium">{g.name}</span>
                    <span className="num shrink-0 text-muted">{Math.round(g.progressPercent)}%</span>
                  </div>
                  <ProgressBar percent={g.progressPercent} label={`Progresso da meta ${g.name}`} />
                  <p className="num mt-1 text-xs text-muted">{brl(g.currentAmount)} de {brl(g.targetAmount)}</p>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard title="Alertas de orçamento" icon={AlertTriangle} to="/app/orcamentos" linkLabel="Ver orçamentos">
          {d.alerts.length === 0 ? (
            <EmptyState title="Orçamento sob controle" description="Nenhuma categoria chegou a 80% do limite neste mês." />
          ) : (
            <ul className="space-y-4">
              {d.alerts.map((b) => (
                <li key={b.id}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
                    <span className="truncate font-medium">{b.category?.name}</span>
                    <Badge tone={b.exceeded ? 'expense' : 'warn'}>{b.exceeded ? 'Limite ultrapassado' : `${Math.round(b.usagePercent)}% do limite`}</Badge>
                  </div>
                  <ProgressBar percent={b.usagePercent} tone={b.exceeded ? 'expense' : 'warn'} label={`Uso do orçamento de ${b.category?.name}`} />
                  <p className="num mt-1 text-xs text-muted">{brl(b.spentAmount)} de {brl(b.amountLimit)}</p>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
    </div>
  )
}
