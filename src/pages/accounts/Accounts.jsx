import { useState } from 'react'
import { Ban, History, Pencil, Plus, Power, Trash2, Wallet } from 'lucide-react'
import { Badge, Button, Card, ConfirmDialog, DataTable, EmptyState, IconButton, Input, Modal, MoneyInput, PageHeader, PageLoader, Select } from '../../components/ui'
import { useRefData } from '../../contexts/RefDataContext'
import { useToast } from '../../contexts/ToastContext'
import { accountsApi, errorMessage, transactionsApi } from '../../services/api'
import { ACCOUNT_TYPES, accountTypeLabel } from '../../utils/constants'
import { brl, fmtDate, fromCents, toCents } from '../../utils/format'
import { useFetch } from '../../hooks/useFetch'
import { TxStatusBadge } from '../transactions/shared'

const EMPTY = { name: '', type: 'checking', initialBalance: '' }

function AccountForm({ account, onClose, onSaved }) {
  const toast = useToast()
  const editing = Boolean(account)
  const [form, setForm] = useState(editing ? { name: account.name, type: account.type, initialBalance: account.initialBalance } : EMPTY)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.name.trim()) errs.name = 'Informe o nome da conta.'
    if (!editing && form.initialBalance === '') errs.initialBalance = 'Informe o saldo inicial (pode ser 0,00).' // RN014
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    try {
      if (editing) await accountsApi.update(account.id, { name: form.name.trim(), type: form.type })
      else await accountsApi.create({ name: form.name.trim(), type: form.type, initialBalance: form.initialBalance })
      toast.success(editing ? 'Conta atualizada.' : 'Conta criada.')
      onSaved()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={editing ? 'Editar conta' : 'Nova conta'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button onClick={submit} loading={saving}>Salvar conta</Button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Input label="Nome da conta" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} placeholder="Ex.: Nubank, Carteira" />
        <Select label="Tipo" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
          {ACCOUNT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </Select>
        <MoneyInput
          label="Saldo inicial"
          value={form.initialBalance}
          onChange={(v) => setForm({ ...form, initialBalance: v })}
          error={errors.initialBalance}
          disabled={editing}
          hint={editing ? 'O saldo inicial não pode ser alterado depois de criada a conta.' : 'Quanto você tem nesta conta hoje.'}
        />
        <button type="submit" className="hidden" />
      </form>
    </Modal>
  )
}

function Statement({ account, onClose }) {
  const { data, loading, error } = useFetch(() => transactionsApi.list({ accountId: account.id }), [account.id])
  const columns = [
    { key: 'transactionDate', header: 'Data', render: (r) => <span className="num">{fmtDate(r.transactionDate)}</span>, sortValue: (r) => r.transactionDate },
    { key: 'description', header: 'Descrição', render: (r) => r.description },
    {
      key: 'amount', header: 'Valor', align: 'right', sortValue: (r) => Number(r.amount),
      render: (r) => {
        // Para transferências, o sinal depende do lado da conta consultada.
        const out = r.type === 'expense' || (r.type === 'transfer' && r.accountId === account.id)
        return <span className={`num font-semibold ${out ? 'text-expense' : 'text-income'}`}>{out ? '−' : '+'} {brl(r.amount)}</span>
      },
    },
    { key: 'status', header: 'Situação', render: (r) => <TxStatusBadge tx={r} /> },
  ]
  return (
    <Modal open onClose={onClose} title={`Movimentações — ${account.name}`} size="lg">
      {loading ? <PageLoader /> : error ? <p className="text-sm text-expense">{error}</p> : (
        <DataTable
          columns={columns}
          rows={data}
          pageSize={8}
          initialSort={{ key: 'transactionDate', dir: 'desc' }}
          empty={<EmptyState title="Nenhuma movimentação nesta conta" description="Os lançamentos e transferências desta conta aparecerão aqui." />}
        />
      )}
    </Modal>
  )
}

export default function Accounts() {
  const { accounts, loading, refresh } = useRefData()
  const toast = useToast()
  const [editing, setEditing] = useState(null) // null | 'new' | account
  const [statement, setStatement] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [busy, setBusy] = useState(false)

  const total = accounts.filter((a) => a.status === 'active').reduce((s, a) => s + toCents(a.currentBalance), 0)

  const toggleStatus = async (acc) => {
    try {
      await accountsApi.update(acc.id, { status: acc.status === 'active' ? 'inactive' : 'active' })
      toast.success(acc.status === 'active' ? 'Conta desativada.' : 'Conta reativada.')
      refresh()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  const remove = async () => {
    setBusy(true)
    try {
      await accountsApi.remove(toDelete.id)
      toast.success('Conta excluída.')
      setToDelete(null)
      refresh()
    } catch (err) {
      // RN016: conta com movimentações só pode ser desativada.
      toast.error(errorMessage(err))
      setToDelete(null)
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <PageLoader />

  return (
    <>
      <PageHeader
        title="Contas"
        description="Onde seu dinheiro está guardado. O saldo atual considera o saldo inicial e as movimentações efetivadas."
        actions={<Button icon={Plus} onClick={() => setEditing('new')}>Nova conta</Button>}
      />

      {accounts.length === 0 ? (
        <Card><EmptyState icon={Wallet} title="Cadastre sua primeira conta" description="Conta corrente, carteira, poupança… Informe o saldo de hoje e comece a lançar receitas e despesas." action={<Button icon={Plus} onClick={() => setEditing('new')}>Nova conta</Button>} /></Card>
      ) : (
        <>
          <p className="mb-4 text-sm text-muted">Saldo das contas ativas: <strong className={`num text-base ${total < 0 ? 'text-expense' : 'text-ink'}`}>{brl(fromCents(total))}</strong></p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {accounts.map((acc) => {
              const inactive = acc.status !== 'active'
              return (
                <Card key={acc.id} className={`flex flex-col p-5 ${inactive ? 'opacity-70' : ''}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-lg font-bold">{acc.name}</h2>
                      <p className="text-sm text-muted">{accountTypeLabel(acc.type)}</p>
                    </div>
                    {inactive && <Badge>Inativa</Badge>}
                  </div>
                  <p className={`num mt-4 font-display text-3xl font-extrabold ${Number(acc.currentBalance) < 0 ? 'text-expense' : ''}`}>{brl(acc.currentBalance)}</p>
                  <p className="num text-xs text-muted">Saldo inicial {brl(acc.initialBalance)}</p>
                  <div className="mt-4 flex items-center gap-1 border-t border-line pt-3">
                    <IconButton icon={History} label="Ver movimentações" onClick={() => setStatement(acc)} />
                    <IconButton icon={Pencil} label="Editar conta" onClick={() => setEditing(acc)} />
                    <IconButton icon={inactive ? Power : Ban} label={inactive ? 'Reativar conta' : 'Desativar conta'} onClick={() => toggleStatus(acc)} />
                    <IconButton icon={Trash2} label="Excluir conta" tone="danger" className="ml-auto" onClick={() => setToDelete(acc)} />
                  </div>
                </Card>
              )
            })}
          </div>
        </>
      )}

      {editing && <AccountForm account={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); refresh() }} />}
      {statement && <Statement account={statement} onClose={() => setStatement(null)} />}
      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={remove}
        loading={busy}
        title="Excluir conta"
        confirmLabel="Excluir conta"
        message={`Excluir "${toDelete?.name}"? Contas com movimentações não podem ser excluídas — nesse caso, desative a conta para preservar o histórico.`}
      />
    </>
  )
}
