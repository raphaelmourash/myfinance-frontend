import { useMemo, useState } from 'react'
import { Archive, ArrowDownToLine, ArrowUpFromLine, History, Pencil, Plus, Target, Trash2 } from 'lucide-react'
import { Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, IconButton, Input, Modal, MoneyInput, PageHeader, PageLoader, ProgressBar, Select, Tabs } from '../../components/ui'
import { useRefData } from '../../contexts/RefDataContext'
import { useToast } from '../../contexts/ToastContext'
import { useFetch } from '../../hooks/useFetch'
import { errorMessage, goalsApi } from '../../services/api'
import { brl, fmtDate, todayStr } from '../../utils/format'

const STATUS = { active: { label: 'Em andamento', tone: 'primary' }, completed: { label: 'Concluída', tone: 'income' }, archived: { label: 'Arquivada', tone: 'neutral' } }

function GoalForm({ goal, onClose, onSaved }) {
  const toast = useToast()
  const editing = Boolean(goal)
  const [form, setForm] = useState({ name: goal?.name ?? '', targetAmount: goal?.targetAmount ?? '', currentAmount: '', targetDate: goal?.targetDate ?? '' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.name.trim()) errs.name = 'Dê um nome à meta.'
    if (!(Number(form.targetAmount) > 0)) errs.targetAmount = 'O valor desejado precisa ser maior que zero.' // RN063
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    try {
      const base = { name: form.name.trim(), targetAmount: form.targetAmount, targetDate: form.targetDate || null }
      if (editing) await goalsApi.update(goal.id, base)
      else await goalsApi.create({ ...base, currentAmount: form.currentAmount || '0.00' })
      toast.success(editing ? 'Meta atualizada.' : 'Meta criada.')
      onSaved()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open onClose={onClose} title={editing ? 'Editar meta' : 'Nova meta'} footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button onClick={submit} loading={saving}>Salvar meta</Button></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Input label="Nome da meta" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} placeholder="Ex.: Viagem de férias" />
        <div className="grid gap-4 sm:grid-cols-2">
          <MoneyInput label="Valor desejado" value={form.targetAmount} onChange={(v) => setForm({ ...form, targetAmount: v })} error={errors.targetAmount} />
          <Input label="Prazo (opcional)" type="date" value={form.targetDate} onChange={(e) => setForm({ ...form, targetDate: e.target.value })} />
        </div>
        {!editing && <MoneyInput label="Já tenho guardado (opcional)" value={form.currentAmount} onChange={(v) => setForm({ ...form, currentAmount: v })} />}
        <button type="submit" className="hidden" />
      </form>
    </Modal>
  )
}

function EntryForm({ goal, initialType, onClose, onSaved }) {
  const toast = useToast()
  const { activeAccounts, refresh } = useRefData()
  const [form, setForm] = useState({ type: initialType, amount: '', accountId: '', entryDate: todayStr(), notes: '' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!(Number(form.amount) > 0)) return setError('O valor precisa ser maior que zero.')
    setSaving(true)
    try {
      await goalsApi.addEntry(goal.id, {
        type: form.type,
        amount: form.amount,
        accountId: form.accountId ? Number(form.accountId) : null,
        entryDate: form.entryDate,
        notes: form.notes.trim() || null,
      })
      toast.success(form.type === 'deposit' ? 'Aporte registrado.' : 'Retirada registrada.')
      refresh()
      onSaved()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open onClose={onClose} title={`${form.type === 'deposit' ? 'Aportar em' : 'Retirar de'} "${goal.name}"`} footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button onClick={submit} loading={saving}>{form.type === 'deposit' ? 'Registrar aporte' : 'Registrar retirada'}</Button></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Select label="Operação" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
          <option value="deposit">Aporte (guardar dinheiro)</option>
          <option value="withdraw">Retirada (usar o que foi guardado)</option>
        </Select>
        <div className="grid gap-4 sm:grid-cols-2">
          <MoneyInput label="Valor" value={form.amount} onChange={(v) => { setForm({ ...form, amount: v }); setError('') }} error={error} />
          <Input label="Data" type="date" value={form.entryDate} onChange={(e) => setForm({ ...form, entryDate: e.target.value })} />
        </div>
        <Select label="Conta (opcional)" value={form.accountId} onChange={(e) => setForm({ ...form, accountId: e.target.value })} hint={form.type === 'deposit' ? 'Se escolher uma conta, o valor sai do saldo dela.' : 'Se escolher uma conta, o valor volta ao saldo dela.'}>
          <option value="">Sem vincular a uma conta</option>
          {activeAccounts.map((a) => <option key={a.id} value={a.id}>{a.name} — {brl(a.currentBalance)}</option>)}
        </Select>
        <Input label="Observação (opcional)" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
        <button type="submit" className="hidden" />
      </form>
    </Modal>
  )
}

function History_({ goal, onClose }) {
  const entries = goal.entries ?? []
  return (
    <Modal open onClose={onClose} title={`Histórico — ${goal.name}`}>
      {entries.length === 0 ? (
        <EmptyState title="Nenhum aporte ou retirada" description="Os movimentos desta meta aparecem aqui." />
      ) : (
        <ul className="divide-y divide-line">
          {entries.map((e) => (
            <li key={e.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="text-sm font-medium">{e.type === 'deposit' ? 'Aporte' : 'Retirada'}</p>
                <p className="num truncate text-xs text-muted">{fmtDate(e.entryDate)}{e.notes ? ` · ${e.notes}` : ''}</p>
              </div>
              <span className={`num text-sm font-semibold ${e.type === 'deposit' ? 'text-income' : 'text-expense'}`}>{e.type === 'deposit' ? '+' : '−'} {brl(e.amount)}</span>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  )
}

export default function Goals() {
  const toast = useToast()
  const { data, loading, error, reload } = useFetch(() => goalsApi.list(), [])
  const [tab, setTab] = useState('active')
  const [editing, setEditing] = useState(null)
  const [entry, setEntry] = useState(null) // { goal, type }
  const [history, setHistory] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [busy, setBusy] = useState(false)

  const list = useMemo(() => (data ?? []).filter((g) => tab === 'all' || g.status === tab), [data, tab])

  const archive = async (g) => {
    try {
      await goalsApi.update(g.id, { status: g.status === 'archived' ? 'active' : 'archived' })
      toast.success(g.status === 'archived' ? 'Meta reativada.' : 'Meta arquivada.')
      reload()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }
  const remove = async () => {
    setBusy(true)
    try {
      await goalsApi.remove(toDelete.id)
      toast.success('Meta excluída.')
      setToDelete(null)
      reload()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title="Metas financeiras" description="Defina quanto quer juntar e acompanhe o progresso a cada aporte." actions={<Button icon={Plus} onClick={() => setEditing('new')}>Nova meta</Button>} />
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[{ value: 'active', label: 'Em andamento' }, { value: 'completed', label: 'Concluídas' }, { value: 'archived', label: 'Arquivadas' }, { value: 'all', label: 'Todas' }]}
      />
      {loading ? <PageLoader /> : error ? <ErrorState message={error} onRetry={reload} /> : list.length === 0 ? (
        <Card><EmptyState icon={Target} title={tab === 'active' ? 'Nenhuma meta em andamento' : 'Nenhuma meta aqui'} description="Crie uma meta como “Reserva de emergência” ou “Notebook novo” e registre aportes." action={<Button icon={Plus} onClick={() => setEditing('new')}>Nova meta</Button>} /></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((g) => {
            const st = STATUS[g.status] ?? STATUS.active
            return (
              <Card key={g.id} className="flex flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="min-w-0 truncate font-display text-lg font-bold">{g.name}</h2>
                  <Badge tone={st.tone}>{st.label}</Badge>
                </div>
                <p className="num mt-3 font-display text-2xl font-extrabold">{brl(g.currentAmount)}</p>
                <p className="num text-sm text-muted">de {brl(g.targetAmount)}{g.targetDate ? ` · até ${fmtDate(g.targetDate)}` : ''}</p>
                <div className="mt-3">
                  <ProgressBar percent={g.progressPercent} tone={g.status === 'completed' ? 'income' : 'primary'} label={`Progresso da meta ${g.name}`} />
                  <p className="num mt-1.5 flex justify-between text-xs text-muted"><span>{Math.round(g.progressPercent)}% concluído</span><span>Faltam {brl(g.remainingAmount)}</span></p>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-1 border-t border-line pt-3">
                  <Button size="sm" variant="secondary" icon={ArrowDownToLine} disabled={g.status === 'archived'} onClick={() => setEntry({ goal: g, type: 'deposit' })}>Aportar</Button>
                  <Button size="sm" variant="ghost" icon={ArrowUpFromLine} disabled={g.status === 'archived'} onClick={() => setEntry({ goal: g, type: 'withdraw' })}>Retirar</Button>
                  <span className="ml-auto flex">
                    <IconButton icon={History} label="Ver histórico" onClick={() => setHistory(g)} />
                    <IconButton icon={Pencil} label="Editar meta" onClick={() => setEditing(g)} />
                    <IconButton icon={Archive} label={g.status === 'archived' ? 'Reativar meta' : 'Arquivar meta'} onClick={() => archive(g)} />
                    <IconButton icon={Trash2} tone="danger" label="Excluir meta" onClick={() => setToDelete(g)} />
                  </span>
                </div>
              </Card>
            )
          })}
        </div>
      )}
      {editing && <GoalForm goal={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload() }} />}
      {entry && <EntryForm goal={entry.goal} initialType={entry.type} onClose={() => setEntry(null)} onSaved={() => { setEntry(null); reload() }} />}
      {history && <History_ goal={data.find((g) => g.id === history.id) ?? history} onClose={() => setHistory(null)} />}
      <ConfirmDialog open={Boolean(toDelete)} onClose={() => setToDelete(null)} onConfirm={remove} loading={busy} title="Excluir meta" confirmLabel="Excluir meta" message={`Excluir "${toDelete?.name}" e todo o histórico de aportes? Para só tirá-la da lista, use "Arquivar".`} />
    </>
  )
}
