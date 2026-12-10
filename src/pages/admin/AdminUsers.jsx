import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { Badge, Card, ConfirmDialog, DataTable, EmptyState, ErrorState, Input, PageHeader, PageLoader, Select } from '../../components/ui'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { useFetch } from '../../hooks/useFetch'
import { adminApi, errorMessage } from '../../services/api'
import { USER_STATUS } from '../../utils/constants'
import { fmtDate, fmtDateTime } from '../../utils/format'

export default function AdminUsers() {
  const { user: me } = useAuth()
  const toast = useToast()
  const { data, loading, error, reload } = useFetch(() => adminApi.users(), [])
  const [q, setQ] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [pending, setPending] = useState(null) // { user, status }
  const [busy, setBusy] = useState(false)

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase()
    return (data ?? []).filter((u) => (!statusFilter || u.status === statusFilter) && (!term || u.name.toLowerCase().includes(term) || u.email.toLowerCase().includes(term)))
  }, [data, q, statusFilter])

  const apply = async () => {
    setBusy(true)
    try {
      await adminApi.setUserStatus(pending.user.id, pending.status)
      toast.success(`${pending.user.name}: ${USER_STATUS[pending.status].label.toLowerCase()}.`)
      setPending(null)
      reload()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const columns = [
    { key: 'name', header: 'Nome', sortValue: (r) => r.name.toLowerCase(), render: (r) => <div><p className="font-medium">{r.name}</p><p className="text-xs text-muted">{r.email}</p></div> },
    { key: 'phone', header: 'Telefone', render: (r) => r.phone || '—' },
    { key: 'birthDate', header: 'Nascimento', render: (r) => <span className="num">{fmtDate(r.birthDate)}</span> },
    { key: 'role', header: 'Perfil', render: (r) => <Badge tone={r.role === 'admin' ? 'primary' : 'neutral'}>{r.role === 'admin' ? 'Administrador' : 'Usuário'}</Badge> },
    { key: 'createdAt', header: 'Cadastro', sortValue: (r) => r.createdAt, render: (r) => <span className="num">{fmtDateTime(r.createdAt)}</span> },
    {
      key: 'status', header: 'Situação',
      render: (r) => (
        <select
          aria-label={`Situação de ${r.name}`}
          value={r.status}
          disabled={r.id === me.id}
          onChange={(e) => setPending({ user: r, status: e.target.value })}
          className="h-8 rounded-lg border border-line bg-surface px-2 text-[13px] font-medium disabled:opacity-50"
          title={r.id === me.id ? 'Você não pode alterar a própria conta' : undefined}
        >
          {Object.entries(USER_STATUS).map(([v, s]) => <option key={v} value={v}>{s.label}</option>)}
        </select>
      ),
    },
  ]

  return (
    <>
      <PageHeader title="Usuários" description="Consulte cadastros e ative ou desative contas. Contas inativas ou bloqueadas não conseguem entrar." />
      <div className="no-print mb-4 grid gap-3 rounded-2xl border border-line bg-surface p-4 sm:grid-cols-[1fr_14rem]">
        <Input label="Buscar por nome ou e-mail" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Digite para filtrar…" />
        <Select label="Situação" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">Todas</option>
          {Object.entries(USER_STATUS).map(([v, s]) => <option key={v} value={v}>{s.label}</option>)}
        </Select>
      </div>
      <Card>
        {loading ? <PageLoader /> : error ? <div className="p-4"><ErrorState message={error} onRetry={reload} /></div> : (
          <DataTable columns={columns} rows={rows} caption="Usuários cadastrados" initialSort={{ key: 'createdAt', dir: 'desc' }} empty={<EmptyState icon={Search} title="Nenhum usuário encontrado" description="Ajuste a busca ou o filtro de situação." />} />
        )}
      </Card>
      <ConfirmDialog
        open={Boolean(pending)}
        onClose={() => setPending(null)}
        onConfirm={apply}
        loading={busy}
        tone={pending?.status === 'active' ? 'primary' : 'danger'}
        title="Alterar situação do usuário"
        confirmLabel="Confirmar"
        message={pending ? `Alterar ${pending.user.name} de “${USER_STATUS[pending.user.status].label}” para “${USER_STATUS[pending.status].label}”?` : ''}
      />
    </>
  )
}
