import { useMemo, useState } from 'react'
import { Ban, CheckCircle2, CreditCard, Pencil, Plus, Repeat, Search, Trash2, TrendingDown, TrendingUp } from 'lucide-react'
import { Badge, Button, Card, ColorDot, ConfirmDialog, DataTable, EmptyState, ErrorState, FilterBar, IconButton, Input, PageHeader, PageLoader, Select, StatCard } from '../../components/ui'
import { useRefData } from '../../contexts/RefDataContext'
import { useToast } from '../../contexts/ToastContext'
import { useFetch } from '../../hooks/useFetch'
import { errorMessage, transactionsApi } from '../../services/api'
import { brl, brlCents, effectiveStatus, fmtDate, monthBounds, toCents } from '../../utils/format'
import TransactionForm from './TransactionForm'
import { TxStatusBadge } from './shared'

const now = new Date()
const defaultPeriod = () => monthBounds(now.getFullYear(), now.getMonth() + 1)

/** Tela única parametrizada para Receitas (kind="income") e Despesas (kind="expense"). */
export default function Transactions({ kind }) {
  const isIncome = kind === 'income'
  const toast = useToast()
  const { categories, accounts, refresh: refreshBalances } = useRefData()
  const [filters, setFilters] = useState({ ...defaultPeriod(), status: '', categoryId: '', accountId: '', q: '' })
  const [editing, setEditing] = useState(null) // null | 'new' | tx
  const [confirm, setConfirm] = useState(null) // { tx, action }
  const [busy, setBusy] = useState(false)

  const { data, loading, error, reload } = useFetch(
    () => transactionsApi.list({
      type: kind,
      startDate: filters.startDate || undefined,
      endDate: filters.endDate || undefined,
      categoryId: filters.categoryId || undefined,
      accountId: filters.accountId || undefined,
    }),
    [kind, filters.startDate, filters.endDate, filters.categoryId, filters.accountId],
  )

  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }))

  const rows = useMemo(() => {
    const q = filters.q.trim().toLowerCase()
    return (data ?? []).filter((t) => {
      if (filters.status && effectiveStatus(t) !== filters.status) return false
      if (q && !t.description.toLowerCase().includes(q)) return false
      return true
    })
  }, [data, filters.status, filters.q])

  const totals = useMemo(() => {
    let settled = 0, pending = 0, overdue = 0
    for (const t of rows) {
      const s = effectiveStatus(t)
      const c = toCents(t.amount)
      if (s === 'paid') settled += c
      else if (s === 'pending') pending += c
      else if (s === 'overdue') overdue += c
    }
    return { settled, pending, overdue }
  }, [rows])

  const run = async () => {
    const { tx, action } = confirm
    setBusy(true)
    try {
      if (action === 'pay') await transactionsApi.pay(tx.id)
      if (action === 'cancel') await transactionsApi.cancel(tx.id)
      if (action === 'delete') await transactionsApi.remove(tx.id)
      toast.success({ pay: isIncome ? 'Recebimento registrado. Saldo atualizado.' : 'Pagamento registrado. Saldo atualizado.', cancel: 'Lançamento cancelado.', delete: 'Lançamento excluído.' }[action])
      setConfirm(null)
      reload()
      refreshBalances()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const typeCategories = categories.filter((c) => c.type === kind)

  const columns = [
    { key: 'transactionDate', header: isIncome ? 'Data' : 'Vencimento', sortValue: (r) => r.transactionDate, render: (r) => <span className="num whitespace-nowrap">{fmtDate(r.transactionDate)}</span> },
    {
      key: 'description', header: 'Descrição', sortValue: (r) => r.description.toLowerCase(),
      render: (r) => (
        <div className="min-w-[10rem]">
          <p className="font-medium">{r.description}</p>
          <div className="mt-0.5 flex flex-wrap gap-1.5">
            {r.creditCard && <Badge tone="primary"><CreditCard className="h-3 w-3" aria-hidden /> {r.creditCard.name}</Badge>}
            {r.totalInstallments > 1 && <Badge>{r.installmentNumber}/{r.totalInstallments}</Badge>}
            {r.isRecurring && <Badge><Repeat className="h-3 w-3" aria-hidden /> Recorrente</Badge>}
          </div>
        </div>
      ),
    },
    { key: 'category', header: 'Categoria', render: (r) => r.category ? <span className="inline-flex items-center gap-2"><ColorDot color={r.category.color} />{r.category.name}</span> : '—' },
    { key: 'account', header: 'Conta', render: (r) => r.account?.name ?? (r.creditCard ? 'Cartão' : '—') },
    {
      key: 'amount', header: 'Valor', align: 'right', sortValue: (r) => Number(r.amount),
      render: (r) => <span className={`num font-semibold ${r.status === 'cancelled' ? 'text-muted line-through' : isIncome ? 'text-income' : 'text-expense'}`}>{brl(r.amount)}</span>,
    },
    { key: 'status', header: 'Situação', render: (r) => <TxStatusBadge tx={r} /> },
    {
      key: 'actions', header: <span className="sr-only">Ações</span>, align: 'right',
      render: (r) => (
        <span className="inline-flex">
          {r.status === 'pending' && <IconButton icon={CheckCircle2} tone="success" label={isIncome ? 'Marcar como recebida' : 'Marcar como paga'} onClick={() => setConfirm({ tx: r, action: 'pay' })} />}
          {r.status !== 'cancelled' && <IconButton icon={Pencil} label="Editar" onClick={() => setEditing(r)} />}
          {r.status !== 'cancelled' && <IconButton icon={Ban} label="Cancelar lançamento" onClick={() => setConfirm({ tx: r, action: 'cancel' })} />}
          <IconButton icon={Trash2} tone="danger" label="Excluir" onClick={() => setConfirm({ tx: r, action: 'delete' })} />
        </span>
      ),
    },
  ]

  const confirmCopy = confirm && {
    pay: { title: isIncome ? 'Marcar como recebida' : 'Marcar como paga', label: isIncome ? 'Confirmar recebimento' : 'Confirmar pagamento', tone: 'primary', text: `${isIncome ? 'Somar' : 'Descontar'} ${brl(confirm.tx.amount)} ${isIncome ? 'ao' : 'do'} saldo da conta?` },
    cancel: { title: 'Cancelar lançamento', label: 'Cancelar lançamento', tone: 'danger', text: confirm.tx.status === 'paid' ? 'Este lançamento já foi efetivado. Ao cancelar, o valor volta ao saldo da conta.' : 'O lançamento ficará como cancelado e não entra nos totais.' },
    delete: { title: 'Excluir lançamento', label: 'Excluir', tone: 'danger', text: confirm.tx.status === 'paid' ? 'Este lançamento já foi efetivado. Ao excluir, o efeito dele no saldo é revertido.' : 'O lançamento será removido definitivamente.' },
  }[confirm.action]

  return (
    <>
      <PageHeader
        title={isIncome ? 'Receitas' : 'Despesas'}
        description={isIncome ? 'Tudo o que entra. Só vira saldo quando for marcada como recebida.' : 'Tudo o que sai. Só desconta do saldo quando for marcada como paga.'}
        actions={<Button icon={Plus} onClick={() => setEditing('new')}>{isIncome ? 'Nova receita' : 'Nova despesa'}</Button>}
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <StatCard label={isIncome ? 'Recebidas' : 'Pagas'} value={brlCents(totals.settled)} icon={isIncome ? TrendingUp : TrendingDown} tone={isIncome ? 'income' : 'expense'} />
        <StatCard label="Pendentes" value={brlCents(totals.pending)} tone="warn" />
        <StatCard label="Vencidas" value={brlCents(totals.overdue)} tone={totals.overdue ? 'expense' : 'default'} hint={isIncome ? 'Previstas para uma data que já passou' : 'Vencimento anterior a hoje'} />
      </div>

      <FilterBar>
        <Input label="De" type="date" value={filters.startDate} onChange={set('startDate')} />
        <Input label="Até" type="date" value={filters.endDate} onChange={set('endDate')} />
        <Select label="Situação" value={filters.status} onChange={set('status')}>
          <option value="">Todas</option>
          <option value="pending">Pendentes</option>
          <option value="paid">{isIncome ? 'Recebidas' : 'Pagas'}</option>
          <option value="overdue">Vencidas</option>
          <option value="cancelled">Canceladas</option>
        </Select>
        <Select label="Categoria" value={filters.categoryId} onChange={set('categoryId')}>
          <option value="">Todas</option>
          {typeCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <Select label="Conta" value={filters.accountId} onChange={set('accountId')}>
          <option value="">Todas</option>
          {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </Select>
        <div className="sm:col-span-2">
          <Input label="Buscar na descrição" value={filters.q} onChange={set('q')} placeholder="Digite parte do nome…" />
        </div>
        <div className="flex items-end">
          <Button variant="ghost" size="md" icon={Search} onClick={() => setFilters({ ...defaultPeriod(), status: '', categoryId: '', accountId: '', q: '' })}>Limpar filtros</Button>
        </div>
      </FilterBar>

      <Card>
        {loading ? <PageLoader /> : error ? <div className="p-4"><ErrorState message={error} onRetry={reload} /></div> : (
          <DataTable
            columns={columns}
            rows={rows}
            caption={isIncome ? 'Receitas' : 'Despesas'}
            initialSort={{ key: 'transactionDate', dir: 'desc' }}
            empty={<EmptyState title={`Nenhuma ${isIncome ? 'receita' : 'despesa'} neste filtro`} description="Ajuste o período ou cadastre um novo lançamento." action={<Button icon={Plus} onClick={() => setEditing('new')}>{isIncome ? 'Nova receita' : 'Nova despesa'}</Button>} />}
          />
        )}
      </Card>

      {editing && (
        <TransactionForm
          kind={kind}
          tx={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload(); refreshBalances() }}
        />
      )}
      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        onConfirm={run}
        loading={busy}
        title={confirmCopy?.title ?? ''}
        confirmLabel={confirmCopy?.label}
        tone={confirmCopy?.tone}
        message={confirmCopy ? `${confirm.tx.description}: ${confirmCopy.text}` : ''}
      />
    </>
  )
}
