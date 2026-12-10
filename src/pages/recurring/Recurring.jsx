import { useState } from 'react'
import { CalendarPlus, Pause, Pencil, Play, Plus, Repeat, Trash2 } from 'lucide-react'
import { Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, IconButton, Input, Modal, MoneyInput, PageHeader, PageLoader, Select } from '../../components/ui'
import { useRefData } from '../../contexts/RefDataContext'
import { useToast } from '../../contexts/ToastContext'
import { useFetch } from '../../hooks/useFetch'
import { errorMessage, recurringApi } from '../../services/api'
import { FREQUENCIES, frequencyLabel } from '../../utils/constants'
import { addDaysToDate, addMonthsToDate, brl, fmtDate, todayStr } from '../../utils/format'

const step = (date, freq) => (freq === 'weekly' ? addDaysToDate(date, 7) : addMonthsToDate(date, freq === 'yearly' ? 12 : 1))

/** Próximas ocorrências calculadas a partir da próxima data da regra (respeita a data final). */
function upcoming(rule, n = 3) {
  const out = []
  let d = rule.nextRunDate
  while (out.length < n && (!rule.endDate || d <= rule.endDate)) {
    out.push(d)
    d = step(d, rule.frequency)
  }
  return out
}

function RuleForm({ rule, onClose, onSaved }) {
  const toast = useToast()
  const { activeCategories, activeAccounts } = useRefData()
  const editing = Boolean(rule)
  const [form, setForm] = useState({
    type: rule?.type ?? 'expense',
    description: rule?.description ?? '',
    amount: rule?.amount ?? '',
    categoryId: rule?.categoryId ? String(rule.categoryId) : '',
    accountId: rule?.accountId ? String(rule.accountId) : activeAccounts[0] ? String(activeAccounts[0].id) : '',
    frequency: rule?.frequency ?? 'monthly',
    nextRunDate: rule?.nextRunDate ?? todayStr(),
    endDate: rule?.endDate ?? '',
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const categories = activeCategories.filter((c) => c.type === form.type)

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.description.trim()) errs.description = 'Informe uma descrição.'
    if (!(Number(form.amount) > 0)) errs.amount = 'O valor precisa ser maior que zero.'
    if (!form.categoryId) errs.categoryId = 'Escolha a categoria.'
    if (!form.accountId) errs.accountId = 'Escolha a conta.'
    if (!form.nextRunDate) errs.nextRunDate = 'Informe a data.'
    if (form.endDate && form.endDate < form.nextRunDate) errs.endDate = 'A data final deve ser posterior à primeira ocorrência.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    const body = {
      description: form.description.trim(),
      amount: form.amount,
      categoryId: Number(form.categoryId),
      accountId: Number(form.accountId),
      frequency: form.frequency,
      nextRunDate: form.nextRunDate,
      endDate: form.endDate || null,
    }
    try {
      if (editing) await recurringApi.update(rule.id, body)
      else await recurringApi.create({ ...body, type: form.type })
      toast.success(editing ? 'Recorrência atualizada.' : 'Recorrência criada.')
      onSaved()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open onClose={onClose} title={editing ? 'Editar recorrência' : 'Nova recorrência'} footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button onClick={submit} loading={saving}>Salvar</Button></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Select label="Tipo" value={form.type} disabled={editing} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value, categoryId: '' }))}>
          <option value="expense">Despesa (aluguel, internet, assinatura…)</option>
          <option value="income">Receita (salário, aluguel recebido…)</option>
        </Select>
        <Input label="Descrição" value={form.description} onChange={set('description')} error={errors.description} placeholder="Ex.: Aluguel" />
        <div className="grid gap-4 sm:grid-cols-2">
          <MoneyInput label="Valor" value={form.amount} onChange={(v) => setForm((f) => ({ ...f, amount: v }))} error={errors.amount} />
          <Select label="Frequência" value={form.frequency} onChange={set('frequency')}>
            {FREQUENCIES.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
          </Select>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Categoria" value={form.categoryId} onChange={set('categoryId')} error={errors.categoryId}>
            <option value="">Selecione…</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <Select label="Conta" value={form.accountId} onChange={set('accountId')} error={errors.accountId}>
            <option value="">Selecione…</option>
            {activeAccounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </Select>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Próxima ocorrência" type="date" value={form.nextRunDate} onChange={set('nextRunDate')} error={errors.nextRunDate} />
          <Input label="Data final (opcional)" type="date" value={form.endDate} onChange={set('endDate')} error={errors.endDate} hint="Deixe em branco para repetir sem fim." />
        </div>
        <button type="submit" className="hidden" />
      </form>
    </Modal>
  )
}

export default function Recurring() {
  const toast = useToast()
  const { refresh } = useRefData()
  const { data, loading, error, reload } = useFetch(() => recurringApi.list(), [])
  const [editing, setEditing] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [busy, setBusy] = useState(false)

  const act = async (fn, okMsg) => {
    try {
      await fn()
      toast.success(okMsg)
      reload()
      refresh()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  const remove = async () => {
    setBusy(true)
    try {
      await recurringApi.remove(toDelete.id)
      toast.success('Recorrência encerrada. Lançamentos já gerados foram mantidos.')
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
      <PageHeader
        title="Despesas recorrentes"
        description="Contas que se repetem. Gere a próxima ocorrência quando chegar a hora — ela entra como pendente em Despesas ou Receitas."
        actions={<Button icon={Plus} onClick={() => setEditing('new')}>Nova recorrência</Button>}
      />
      {loading ? <PageLoader /> : error ? <ErrorState message={error} onRetry={reload} /> : data.length === 0 ? (
        <Card><EmptyState icon={Repeat} title="Nenhuma recorrência cadastrada" description="Cadastre aluguel, internet, assinaturas ou o salário e deixe o MyFinance lembrar por você." action={<Button icon={Plus} onClick={() => setEditing('new')}>Nova recorrência</Button>} /></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.map((r) => {
            const finished = r.endDate && r.nextRunDate > r.endDate
            const state = finished ? { label: 'Encerrada', tone: 'neutral' } : r.active ? { label: 'Ativa', tone: 'income' } : { label: 'Pausada', tone: 'warn' }
            return (
              <Card key={r.id} className="flex flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="truncate font-display text-lg font-bold">{r.description}</h2>
                    <p className="text-sm text-muted">{frequencyLabel(r.frequency)} · {r.category?.name} · {r.account?.name ?? 'Cartão'}</p>
                  </div>
                  <Badge tone={state.tone}>{state.label}</Badge>
                </div>
                <p className={`num mt-3 font-display text-2xl font-extrabold ${r.type === 'income' ? 'text-income' : 'text-expense'}`}>{brl(r.amount)}</p>
                <div className="mt-3 text-sm">
                  <p className="font-semibold">Próximas ocorrências</p>
                  {finished || !r.active ? (
                    <p className="text-muted">{finished ? 'Sem novas ocorrências.' : 'Pausada — nenhuma será gerada.'}</p>
                  ) : (
                    <p className="num text-muted">{upcoming(r).map(fmtDate).join(' · ')}</p>
                  )}
                  {r.endDate && <p className="num mt-1 text-xs text-muted">Termina em {fmtDate(r.endDate)}</p>}
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-1 border-t border-line pt-3">
                  <Button size="sm" variant="secondary" icon={CalendarPlus} disabled={!r.active || finished} onClick={() => act(() => recurringApi.generate(r.id), 'Ocorrência gerada como pendente.')}>Gerar próxima</Button>
                  <span className="ml-auto flex">
                    <IconButton icon={r.active ? Pause : Play} label={r.active ? 'Pausar recorrência' : 'Retomar recorrência'} onClick={() => act(() => (r.active ? recurringApi.pause(r.id) : recurringApi.resume(r.id)), r.active ? 'Recorrência pausada.' : 'Recorrência retomada.')} />
                    <IconButton icon={Pencil} label="Editar" onClick={() => setEditing(r)} />
                    <IconButton icon={Trash2} tone="danger" label="Encerrar recorrência" onClick={() => setToDelete(r)} />
                  </span>
                </div>
              </Card>
            )
          })}
        </div>
      )}
      {editing && <RuleForm rule={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload() }} />}
      <ConfirmDialog open={Boolean(toDelete)} onClose={() => setToDelete(null)} onConfirm={remove} loading={busy} title="Encerrar recorrência" confirmLabel="Encerrar" message={`Encerrar "${toDelete?.description}"? Ela não gerará novas ocorrências. Os lançamentos já criados continuam no histórico.`} />
    </>
  )
}
