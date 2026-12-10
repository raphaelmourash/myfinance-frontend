import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Link } from 'react-router-dom'
import { Activity, Landmark, Tag, Target, UserCheck, UserX, Users } from 'lucide-react'
import { ChartCard, ChartTooltip } from '../../components/charts/ChartParts'
import { Badge, Card, ErrorState, PageHeader, PageLoader, StatCard } from '../../components/ui'
import { useFetch } from '../../hooks/useFetch'
import { adminApi } from '../../services/api'
import { USER_STATUS } from '../../utils/constants'
import { MONTHS_SHORT, addMonths, fmtDateTime } from '../../utils/format'

export default function AdminOverview() {
  const { data, loading, error, reload } = useFetch(async () => {
    const [stats, users] = await Promise.all([adminApi.stats(), adminApi.users()])
    return { stats, users }
  }, [])

  const signups = useMemo(() => {
    if (!data) return []
    const now = new Date()
    return Array.from({ length: 6 }, (_, i) => addMonths(now.getFullYear(), now.getMonth() + 1, i - 5)).map((m) => ({
      label: `${MONTHS_SHORT[m.month - 1]}/${String(m.year).slice(2)}`,
      count: data.users.filter((u) => {
        const d = new Date(u.createdAt)
        return d.getFullYear() === m.year && d.getMonth() + 1 === m.month
      }).length,
    }))
  }, [data])

  if (loading) return <PageLoader />
  if (error) return <ErrorState message={error} onRetry={reload} />
  const { stats, users } = data
  const recent = [...users].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5)

  return (
    <>
      <PageHeader title="Administração" description="Indicadores gerais da plataforma. Por privacidade, lançamentos financeiros dos usuários não são exibidos aqui." />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Usuários" value={String(stats.totalUsers)} icon={Users} />
        <StatCard label="Ativos" value={String(stats.activeUsers)} icon={UserCheck} tone="income" />
        <StatCard label="Inativos ou bloqueados" value={String(stats.inactiveUsers)} icon={UserX} tone={stats.inactiveUsers ? 'warn' : 'default'} />
        <StatCard label="Contas financeiras" value={String(stats.totalAccounts)} icon={Landmark} />
        <StatCard label="Metas criadas" value={String(stats.totalGoals)} icon={Target} />
        <StatCard label="Categorias padrão" value={String(stats.defaultCategories)} icon={Tag} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Novos cadastros" subtitle="Usuários criados nos últimos 6 meses" table={{ columns: ['Mês', 'Cadastros'], rows: signups.map((s) => [s.label, String(s.count)]) }}>
          <div className="h-60" role="img" aria-label="Gráfico de barras de novos cadastros por mês">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={signups} margin={{ top: 8, right: 4, left: -20, bottom: 0 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                <Tooltip cursor={{ fill: 'var(--surface-2)' }} content={<ChartTooltip format={(v) => String(v)} />} />
                <Bar dataKey="count" name="Cadastros" fill="var(--primary)" radius={[4, 4, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold"><Activity className="h-4 w-4 text-muted" aria-hidden /> Cadastros recentes</h2>
            <Link to="/app/admin/usuarios" className="text-[13px] font-semibold text-primary hover:underline">Ver todos</Link>
          </div>
          <ul className="divide-y divide-line">
            {recent.map((u) => (
              <li key={u.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{u.name}</p>
                  <p className="num truncate text-xs text-muted">{u.email} · {fmtDateTime(u.createdAt)}</p>
                </div>
                <Badge tone={USER_STATUS[u.status]?.tone}>{USER_STATUS[u.status]?.label ?? u.status}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  )
}
