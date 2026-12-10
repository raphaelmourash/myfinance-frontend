import { useMemo, useState } from 'react'
import { ArrowRight, ArrowLeftRight, Ban, Plus, Trash2 } from 'lucide-react'
import { Button, Card, ConfirmDialog, DataTable, EmptyState, ErrorState, IconButton, Input, Modal, MoneyInput, PageHeader, PageLoader, Select } from '../../components/ui'
import { useRefData } from '../../contexts/RefDataContext'
import { useToast } from '../../contexts/ToastContext'
import { useFetch } from '../../hooks/useFetch'
import { errorMessage, transactionsApi } from '../../services/api'
import { brl, fmtDate, todayStr } from '../../utils/format'
import { TxStatusBadge } from '../transactions/shared'

function TransferForm({ onClose, onSaved }) {
  const toast = useToast()
  const { activeAccounts, categories } = useRefData()
  const [form, setForm] = useState({
    sourceId: activeAccounts[0] ? String(activeAccounts[0].id) : '',
    destId: activeAccounts[1] ? String(activeAccounts[1].id) : '',
    amount: '',
    date: todayStr(),
    description: '',
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  // O backend exige uma categoria em todo lançamento. Transferências não entram em relatórios
  // por categoria, então usamos uma categoria de despesa qualquer só para satisfazer a regra.
  const placeholderCategory = useMemo(() => {
    const expense = categories.filter((c) => c.type === 'expense')
    return expense.find((c) => /outr/i.test(c.name)) ?? expense[0]
  }, [categories])

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.sourceId) errs.sourceId = 'Escolha a conta de origem.'
    if (!form.destId) errs.destId = 'Escolha a conta de destino.'
    if (form.sourceId && form.sourceId === form.destId) errs.destId = 'A conta de destino deve ser diferente da origem.' // RN058
    if (!(Number(form.amount) > 0)) errs.amount = 'O valor precisa ser maior que zero.' // RN059
    if (!form.date) errs.date = 'Informe a data.'
    if (!placeholderCategory) errs.sourceId = 'Cadastre ao menos uma categoria de despesa para registrar transferências.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    try {
      await transactionsApi.create({
        type: 'transfer',
        accountId: Number(form.sourceId),
        destinationAccountId: Number(form.destId),
        categoryId: placeholderCategory.id,
        amount: form.amount,
        transactionDate: form.date,
        description: form.description.trim() || 'Transferência entre contas',
        status: 'paid',
      })
      toast.success('Transferência realizada.')
      onSaved()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open onClose={onClose} title="Nova transferência" footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button onClick={submit} loading={saving}>Transferir</Button></>}>
      {activeAccounts.length < 2 && <p className="mb-4 rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn">Você precisa de pelo menos duas contas ativas para transferir.</p>}
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="De (origem)" value={form.sourceId} onChange={set('sourceId')} error={errors.sourceId}>
            <option value="">Selecione…</option>
            {activeAccounts.map((a) => <option key={a.id} value={a.id}>{a.name} — {brl(a.currentBalance)}</option>)}
          </Select>
          <Select label="Para (destino)" value={form.destId} onChange={set('destId')} error={errors.destId}>
            <option value="">Selecione…</option>
            {activeAccounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </Select>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <MoneyInput label="Valor" value={form.amount} onChange={(v) => setForm((f) => ({ ...f, amount: v }))} error={errors.amount} />
          <Input label="Data" type="date" value={form.date} onChange={set('date')} error={errors.date} />
        </div>
        <Input label="Descrição (opcional)" value={form.description} onChange={set('description')} placeholder="Ex.: Reserva do mês" />
        <p className="text-xs text-muted">Transferências movimentam o saldo das duas contas e não contam como receita nem despesa.</p>
        <button type="submit" className="hidden" />
      </form>
    </Modal>
  )
}

export default function Transfers() {
  const toast = useToast()
  const { accounts, refresh } = useRefData()
  const { data, loading, error, reload } = useFetch(() => transactionsApi.list({ type: 'transfer' }), [])
  const [creating, setCreating] = useState(false)
  const [confirm, setConfirm] = useState(null)
  const [busy, setBusy] = useState(false)

  const name = (id) => accounts.find((a) => a.id === id)?.name ?? `Conta #${id}`

  const run = async () => {
    setBusy(true)
    try {
      if (confirm.action === 'cancel') await transactionsApi.cancel(confirm.tx.id)
      else await transactionsApi.remove(confirm.tx.id)
      toast.success(confirm.action === 'cancel' ? 'Transferência cancelada. Os saldos foram revertidos.' : 'Transferência excluída.')
      setConfirm(null)
      reload()
      refresh()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const columns = [
    { key: 'transactionDate', header: 'Data', sortValue: (r) => r.transactionDate, render: (r) => <span className="num">{fmtDate(r.transactionDate)}</span> },
    {
      key: 'route', header: 'Origem → destino',
      render: (r) => (
        <span className="inline-flex flex-wrap items-center gap-2 font-medium">
          {r.account?.name ?? name(r.accountId)} <ArrowRight className="h-3.5 w-3.5 text-muted" aria-hidden /> {r.destinationAccount?.name ?? name(r.destinationAccountId)}
        </span>
      ),
    },
    { key: 'description', header: 'Descrição', render: (r) => r.description },
    { key: 'amount', header: 'Valor', align: 'right', sortValue: (r) => Number(r.amount), render: (r) => <span className={`num font-semibold ${r.status === 'cancelled' ? 'text-muted line-through' : ''}`}>{brl(r.amount)}</span> },
    { key: 'status', header: 'Situação', render: (r) => <TxStatusBadge tx={r} /> },
    {
      key: 'actions', header: <span className="sr-only">Ações</span>, align: 'right',
      render: (r) => (
        <span className="inline-flex">
          {r.status !== 'cancelled' && <IconButton icon={Ban} label="Cancelar transferência" onClick={() => setConfirm({ tx: r, action: 'cancel' })} />}
          <IconButton icon={Trash2} tone="danger" label="Excluir" onClick={() => setConfirm({ tx: r, action: 'delete' })} />
        </span>
      ),
    },
  ]

  return (
    <>
      <PageHeader title="Transferências" description="Mova dinheiro entre as suas contas sem alterar receitas e despesas." actions={<Button icon={Plus} onClick={() => setCreating(true)}>Nova transferência</Button>} />
      <Card>
        {loading ? <PageLoader /> : error ? <div className="p-4"><ErrorState message={error} onRetry={reload} /></div> : (
          <DataTable
            columns={columns}
            rows={data}
            caption="Histórico de transferências"
            initialSort={{ key: 'transactionDate', dir: 'desc' }}
            empty={<EmptyState icon={ArrowLeftRight} title="Nenhuma transferência ainda" description="Ao transferir, o valor sai de uma conta e entra na outra." action={<Button icon={Plus} onClick={() => setCreating(true)}>Nova transferência</Button>} />}
          />
        )}
      </Card>
      {creating && <TransferForm onClose={() => setCreating(false)} onSaved={() => { setCreating(false); reload(); refresh() }} />}
      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        onConfirm={run}
        loading={busy}
        title={confirm?.action === 'cancel' ? 'Cancelar transferência' : 'Excluir transferência'}
        confirmLabel={confirm?.action === 'cancel' ? 'Cancelar transferência' : 'Excluir'}
        message="Os saldos das duas contas voltam ao que eram antes desta transferência."
      />
    </>
  )
}
