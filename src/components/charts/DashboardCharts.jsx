import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { brl, brlCompact } from '../../utils/format'
import { ChartCard, ChartTooltip, LegendItem } from './ChartParts'

// Cores de papel (receita/despesa/saldo) vêm das variáveis do tema — acompanham claro/escuro.
const INCOME = 'var(--income)'
const EXPENSE = 'var(--expense)'
const BALANCE = 'var(--primary)'

const axisProps = { tickLine: false, axisLine: false }

export function IncomeExpenseChart({ data }) {
  return (
    <ChartCard
      title="Receitas x despesas"
      subtitle="Valores efetivados nos últimos 6 meses"
      legend={<><LegendItem color={INCOME} label="Receitas" /><LegendItem color={EXPENSE} label="Despesas" /></>}
      table={{ columns: ['Mês', 'Receitas', 'Despesas'], rows: data.map((d) => [d.label, brl(d.income), brl(d.expense)]) }}
    >
      <div className="h-64" role="img" aria-label="Gráfico de barras comparando receitas e despesas por mês">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barGap={2} margin={{ top: 8, right: 4, left: -8, bottom: 0 }}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis dataKey="label" {...axisProps} />
            <YAxis {...axisProps} tickFormatter={brlCompact} width={84} />
            <Tooltip cursor={{ fill: 'var(--surface-2)' }} content={<ChartTooltip format={brl} />} />
            <Bar dataKey="income" name="Receitas" fill={INCOME} radius={[4, 4, 0, 0]} maxBarSize={28} />
            <Bar dataKey="expense" name="Despesas" fill={EXPENSE} radius={[4, 4, 0, 0]} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  )
}

export function CategoryBarsChart({ data, monthText }) {
  const height = Math.max(160, data.length * 38)
  return (
    <ChartCard
      title="Despesas por categoria"
      subtitle={`Onde o dinheiro foi em ${monthText}`}
      table={{ columns: ['Categoria', 'Valor'], rows: data.map((d) => [d.name, brl(d.value)]) }}
    >
      {data.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted">Nenhuma despesa paga neste mês.</p>
      ) : (
        <div style={{ height }} role="img" aria-label="Gráfico de barras horizontais das despesas por categoria">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid horizontal={false} strokeDasharray="3 3" />
              <XAxis type="number" {...axisProps} tickFormatter={brlCompact} />
              <YAxis type="category" dataKey="name" {...axisProps} width={104} tick={{ fontSize: 12 }} />
              <Tooltip cursor={{ fill: 'var(--surface-2)' }} content={<ChartTooltip format={brl} />} />
              <Bar dataKey="value" name="Despesas" radius={[0, 4, 4, 0]} maxBarSize={22}>
                {data.map((d) => <Cell key={d.name} fill={BALANCE} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  )
}

export function BalanceChart({ data }) {
  return (
    <ChartCard
      title="Evolução do saldo"
      subtitle="Saldo total das contas ao final de cada mês"
      table={{ columns: ['Mês', 'Saldo'], rows: data.map((d) => [d.label, brl(d.balance)]) }}
    >
      <div className="h-64" role="img" aria-label="Gráfico de linha da evolução do saldo">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis dataKey="label" {...axisProps} />
            <YAxis {...axisProps} tickFormatter={brlCompact} width={84} domain={['auto', 'auto']} />
            <Tooltip content={<ChartTooltip format={brl} />} />
            <Line type="monotone" dataKey="balance" name="Saldo" stroke={BALANCE} strokeWidth={2} dot={{ r: 4, fill: BALANCE, stroke: 'var(--surface)', strokeWidth: 2 }} activeDot={{ r: 6 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  )
}

export function ExpenseTrendChart({ data }) {
  return (
    <ChartCard
      title="Despesas mensais"
      subtitle="Despesas efetivadas nos últimos 12 meses"
      table={{ columns: ['Mês', 'Despesas'], rows: data.map((d) => [d.label, brl(d.expense)]) }}
    >
      <div className="h-64" role="img" aria-label="Gráfico de linha das despesas mensais">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" />
            <YAxis {...axisProps} tickFormatter={brlCompact} width={84} />
            <Tooltip content={<ChartTooltip format={brl} />} />
            <Line type="monotone" dataKey="expense" name="Despesas" stroke={EXPENSE} strokeWidth={2} dot={{ r: 3, fill: EXPENSE, stroke: 'var(--surface)', strokeWidth: 2 }} activeDot={{ r: 5 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  )
}
