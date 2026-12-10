import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Download, Printer } from 'lucide-react'
import { ChartCard, ChartTooltip, LegendItem } from '../../components/charts/ChartParts'
import { Badge, Button, Card, ColorDot, DataTable, EmptyState, ErrorState, FilterBar, Input, PageHeader, PageLoader, ProgressBar, Select, StatCard, Tabs } from '../../components/ui'
import { useRefData } from '../../contexts/RefDataContext'
import { useToast } from '../../contexts/ToastContext'
import { useFetch } from '../../hooks/useFetch'
import { cardsApi, errorMessage, goalsApi, reportsApi } from '../../services/api'
import { brl, brlCompact, downloadBlob, fmtDate, monthBounds } from '../../utils/format'
import { TxStatusBadge } from '../transactions/shared'
import { groupInvoices } from '../credit-cards/cardUtils'

const TABS = [
  { value: 'income', label: 'Receitas' },
  { value: 'expenses', label: 'Despesas' },
  { value: 'cashflow', label: 'Fluxo de caixa' },
  { value: 'cards', label: 'Cartões' },
  { value: 'goals', label: 'Metas' },
]
const TYPE_LABEL = { income: 'Receita', expense: 'Despesa', transfer: 'Transferência' }

function itemColumns() {
  return [
    { key: 'transactionDate', header: 'Data', sortValue: (r) => r.transactionDate, render: (r) => <span className="num whitespace-nowrap">{fmtDate(r.transactionDate)}</span> },
    { key: 'description', header: 'Descrição', sortValue: (r) => r.description.toLowerCase(), render: (r) => r.description },
    { key: 'type', header: 'Tipo', render: (r) => TYPE_LABEL[r.type] ?? r.type },
    { key: 'category', header: 'Categoria', render: (r) => r.category ? <span className="inline-flex items-center gap-2"><ColorDot color={r.category.color} />{r.category.name}</span> : '—' },
    { key: 'account', header: 'Conta', render: (r) => r.account?.name ?? '—' },
    { key: 'amount', header: 'Valor', align: 'right', sortValue: (r) => Number(r.amount), render: (r) => <span className={`num font-semibold ${r.type === 'income' ? 'text-income' : r.type === 'expense' ? 'text-expense' : ''}`}>{brl(r.amount)}</span> },
    { key: 'status', header: 'Situação', render: (r) => <TxStatusBadge tx={r} /> },
  ]
}

/** Realizado x previsto por categoria (RN077). */
function CategoryBreakdown({ rows, tone }) {
  const data = rows.map((r) => ({ name: r.name, realized: Number(r.realized), forecast: Number(r.forecast) }))
  if (!data.length) return null
  const color = tone === 'income' ? 'var(--income)' : 'var(--expense)'
  return (
    <ChartCard
      className="mb-4"
      title="Por categoria"
      subtitle="Realizado (efetivado) e previsto (pendente e vencido)"
      legend={<><LegendItem color={color} label="Realizado" /><LegendItem color="var(--warn)" label="Previsto" /></>}
      table={{ columns: ['Categoria', 'Realizado', 'Previsto'], rows: data.map((d) => [d.name, brl(d.realized), brl(d.forecast)]) }}
    >
      <div style={{ height: Math.max(160, data.length * 40) }} role="img" aria-label="Gráfico de barras por categoria, realizado e previsto">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
            <CartesianGrid horizontal={false} strokeDasharray="3 3" />
            <XAxis type="number" tickLine={false} axisLine={false} tickFormatter={brlCompact} />
            <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} width={110} tick={{ fontSize: 12 }} />
            <Tooltip cursor={{ fill: 'var(--surface-2)' }} content={<ChartTooltip format={brl} />} />
            <Bar dataKey="realized" name="Realizado" stackId="a" fill={color} maxBarSize={22} />
            <Bar dataKey="forecast" name="Previsto" stackId="a" fill="var(--warn)" radius={[0, 4, 4, 0]} maxBarSize={22} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  )
}

function TransactionsReport({ kind, params }) {
  const isIncome = kind === 'income'
  const { data, loading, error, reload } = useFetch(() => (isIncome ? reportsApi.income(params) : reportsApi.expenses(params)), [kind, JSON.stringify(params)])
  if (loading && !data) return <PageLoader />
  if (error) return <ErrorState message={error} onRetry={reload} />
  const top = [...data.items].filter((i) => i.status !== 'cancelled').sort((a, b) => Number(b.amount) - Number(a.amount)).slice(0, 5)
  return (
    <>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={isIncome ? 'Recebido' : 'Pago'} value={brl(data.realized)} tone={isIncome ? 'income' : 'expense'} hint="Valor realizado" />
        <StatCard label="Pendente" value={brl(data.pending)} tone="warn" hint="Previsto, dentro do prazo" />
        <StatCard label="Vencido" value={brl(data.overdue)} tone={Number(data.overdue) ? 'expense' : 'default'} hint="Previsto, prazo vencido" />
        <StatCard label="Total previsto + realizado" value={brl(data.projectedTotal)} />
      </div>
      <CategoryBreakdown rows={data.byCategory} tone={isIncome ? 'income' : 'expense'} />
      {!isIncome && top.length > 0 && (
        <Card className="mb-4 p-5">
          <h2 className="mb-2 font-display text-lg font-bold">Maiores despesas</h2>
          <ol className="divide-y divide-line">
            {top.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="min-w-0 truncate">{t.description} <span className="num text-muted">· {fmtDate(t.transactionDate)}</span></span>
                <span className="num font-semibold text-expense">{brl(t.amount)}</span>
              </li>
            ))}
          </ol>
        </Card>
      )}
      <Card className="print-area">
        <DataTable columns={itemColumns()} rows={data.items} caption="Lançamentos do relatório" initialSort={{ key: 'transactionDate', dir: 'desc' }} empty={<EmptyState title="Nenhum lançamento para estes filtros" description="Ajuste o período, a categoria ou a conta." />} />
      </Card>
    </>
  )
}

function CashFlowReport({ params }) {
  const { data, loading, error, reload } = useFetch(() => reportsApi.cashFlow(params), [JSON.stringify(params)])
  if (loading && !data) return <PageLoader />
  if (error) return <ErrorState message={error} onRetry={reload} />
  const { realized, forecast } = data
  return (
    <>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Saldo atual das contas" value={brl(data.currentAccountsBalance)} />
        <StatCard label="Entradas realizadas" value={brl(realized.inflows)} tone="income" />
        <StatCard label="Saídas realizadas" value={brl(realized.outflows)} tone="expense" />
        <StatCard label="Resultado realizado" value={brl(realized.net)} tone={Number(realized.net) < 0 ? 'expense' : 'income'} />
        <StatCard label="Entradas previstas" value={brl(forecast.inflows)} tone="warn" />
        <StatCard label="Saídas previstas" value={brl(forecast.outflows)} tone="warn" />
        <StatCard label="Resultado projetado" value={brl(forecast.netProjected)} tone={Number(forecast.netProjected) < 0 ? 'expense' : 'income'} hint="Realizado + previsto" />
      </div>
      <p className="mb-3 text-sm text-muted">Transferências entre contas aparecem na lista, mas não entram nos totais de entradas e saídas.</p>
      <Card className="print-area">
        <DataTable columns={itemColumns()} rows={data.items} caption="Movimentações do período" initialSort={{ key: 'transactionDate', dir: 'desc' }} empty={<EmptyState title="Nenhuma movimentação para estes filtros" />} />
      </Card>
    </>
  )
}

function CardsReport({ params }) {
  const { data, loading, error, reload } = useFetch(async () => {
    const cards = await cardsApi.list()
    const range = { startDate: params.startDate, endDate: params.endDate }
    return Promise.all(cards.map(async (c) => ({ card: c, inv: await cardsApi.invoices(c.id, range) })))
  }, [params.startDate, params.endDate])
  if (loading && !data) return <PageLoader />
  if (error) return <ErrorState message={error} onRetry={reload} />
  if (!data.length) return <Card><EmptyState title="Nenhum cartão cadastrado" /></Card>
  return (
    <div className="space-y-4 print-area">
      {data.map(({ card, inv }) => {
        const invoices = groupInvoices(inv.transactions, inv.card)
        return (
          <Card key={card.id} className="p-5">
            <h2 className="font-display text-lg font-bold">{card.name}</h2>
            <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatCard label="Compras no período" value={String(inv.invoice.transactionCount)} />
              <StatCard label="Limite comprometido" value={brl(inv.invoice.openAmount)} tone="warn" />
              <StatCard label="Pagamentos realizados" value={brl(inv.invoice.paidAmount)} tone="income" />
              <StatCard label="Total no período" value={brl(inv.invoice.totalAmount)} />
            </div>
            {invoices.length > 0 && (
              <ul className="mt-4 divide-y divide-line text-sm">
                {invoices.map((i) => (
                  <li key={i.key} className="flex items-center justify-between gap-3 py-2">
                    <span>Fatura {String(i.month).padStart(2, '0')}/{i.year} <span className="num text-muted">· vence {fmtDate(i.dueDate)}</span></span>
                    <span className="flex items-center gap-3"><Badge tone={i.paid ? 'income' : 'warn'}>{i.paid ? 'Paga' : 'Em aberto'}</Badge><span className="num font-semibold">{brl(i.totalCents / 100)}</span></span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )
      })}
    </div>
  )
}

function GoalsReport() {
  const { data, loading, error, reload } = useFetch(() => goalsApi.list(), [])
  if (loading && !data) return <PageLoader />
  if (error) return <ErrorState message={error} onRetry={reload} />
  const active = data.filter((g) => g.status === 'active')
  const done = data.filter((g) => g.status === 'completed')
  const Section = ({ title, goals }) => (
    <Card className="mb-4 p-5">
      <h2 className="mb-3 font-display text-lg font-bold">{title} <span className="text-muted">({goals.length})</span></h2>
      {goals.length === 0 ? <p className="text-sm text-muted">Nenhuma meta aqui.</p> : (
        <ul className="space-y-4">
          {goals.map((g) => (
            <li key={g.id}>
              <div className="mb-1.5 flex justify-between gap-2 text-sm"><span className="font-medium">{g.name}</span><span className="num text-muted">{Math.round(g.progressPercent)}%</span></div>
              <ProgressBar percent={g.progressPercent} tone={g.status === 'completed' ? 'income' : 'primary'} label={`Progresso da meta ${g.name}`} />
              <p className="num mt-1 text-xs text-muted">{brl(g.currentAmount)} de {brl(g.targetAmount)}{g.targetDate ? ` · prazo ${fmtDate(g.targetDate)}` : ''}</p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
  return <div className="print-area"><Section title="Em andamento" goals={active} /><Section title="Concluídas" goals={done} /></div>
}

export default function Reports() {
  const toast = useToast()
  const { categories, accounts } = useRefData()
  const [tab, setTab] = useState('expenses')
  const now = new Date()
  const [filters, setFilters] = useState({ ...monthBounds(now.getFullYear(), now.getMonth() + 1), categoryId: '', accountId: '', status: '' })
  const [exporting, setExporting] = useState(false)
  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }))

  // Parâmetros enviados à API: os filtros funcionam de forma combinada (RN076).
  const params = useMemo(() => {
    const p = {}
    for (const [k, v] of Object.entries(filters)) if (v) p[k] = v
    return p
  }, [filters])

  const catType = tab === 'income' ? 'income' : tab === 'expenses' ? 'expense' : null
  const categoryOptions = catType ? categories.filter((c) => c.type === catType) : categories
  const usesTxFilters = ['income', 'expenses', 'cashflow'].includes(tab)

  const exportCsv = async () => {
    setExporting(true)
    try {
      // A exportação respeita os mesmos filtros da tela (RN078).
      const type = tab === 'income' ? 'income' : tab === 'expenses' ? 'expense' : undefined
      const blob = await reportsApi.exportCsv({ ...params, ...(type ? { type } : {}) })
      downloadBlob(blob, `myfinance-${tab}.csv`)
      toast.success('CSV exportado.')
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setExporting(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Relatórios"
        description="Analise suas finanças por período, categoria e conta. Exporte em CSV ou salve como PDF."
        actions={
          <>
            {usesTxFilters && <Button variant="secondary" icon={Download} loading={exporting} onClick={exportCsv}>Exportar CSV</Button>}
            <Button variant="secondary" icon={Printer} onClick={() => window.print()}>Salvar em PDF</Button>
          </>
        }
      />
      <Tabs tabs={TABS} value={tab} onChange={(v) => { setTab(v); setFilters((f) => ({ ...f, categoryId: '' })) }} />

      <FilterBar>
        <Input label="De" type="date" value={filters.startDate} onChange={set('startDate')} />
        <Input label="Até" type="date" value={filters.endDate} onChange={set('endDate')} />
        {usesTxFilters && (
          <>
            <Select label="Categoria" value={filters.categoryId} onChange={set('categoryId')}>
              <option value="">Todas</option>
              {categoryOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
            <Select label="Conta" value={filters.accountId} onChange={set('accountId')}>
              <option value="">Todas</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </Select>
            <Select label="Situação" value={filters.status} onChange={set('status')}>
              <option value="">Todas</option>
              <option value="paid">Realizadas</option>
              <option value="pending">Pendentes</option>
              <option value="overdue">Vencidas</option>
              <option value="cancelled">Canceladas</option>
            </Select>
          </>
        )}
      </FilterBar>

      <p className="mb-4 hidden text-sm print:block">Período: {fmtDate(filters.startDate)} a {fmtDate(filters.endDate)}</p>

      {tab === 'income' && <TransactionsReport kind="income" params={params} />}
      {tab === 'expenses' && <TransactionsReport kind="expense" params={params} />}
      {tab === 'cashflow' && <CashFlowReport params={params} />}
      {tab === 'cards' && <CardsReport params={params} />}
      {tab === 'goals' && <GoalsReport />}
    </>
  )
}
