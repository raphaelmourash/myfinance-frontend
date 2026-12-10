import { useState } from 'react'
import { Copy, Pencil, PiggyBank, Plus, Trash2 } from 'lucide-react'
import CategoryIcon from '../../components/CategoryIcon'
import { Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, IconButton, Modal, MonthPicker, MoneyInput, PageHeader, PageLoader, ProgressBar, Select, StatCard } from '../../components/ui'
import { useRefData } from '../../contexts/RefDataContext'
import { useToast } from '../../contexts/ToastContext'
import { useFetch } from '../../hooks/useFetch'
import { budgetsApi, errorMessage } from '../../services/api'
import { addMonths, brl, brlCents, MONTHS_PT, toCents } from '../../utils/format'

function BudgetForm({ budget, period, taken, onClose, onSaved }) {
  const toast = useToast()
  const { activeCategories } = useRefData()
  const editing = Boolean(budget)
  const options = activeCategories.filter((c) => c.type === 'expense' && !taken.has(c.id))
  const [categoryId, setCategoryId] = useState(budget ? String(budget.categoryId) : '')
  const [amount, setAmount] = useState(budget?.amountLimit ?? '')
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!categoryId) errs.categoryId = 'Escolha a categoria.'
    if (!(Number(amount) > 0)) errs.amount = 'O limite precisa ser maior que zero.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    try {
      if (editing) await budgetsApi.update(budget.id, { amountLimit: amount })
      else await budgetsApi.upsert({ categoryId: Number(categoryId), month: period.month, year: period.year, amountLimit: amount })
      toast.success('Limite salvo.')
      onSaved()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open onClose={onClose} title={editing ? 'Editar limite' : 'Novo limite mensal'} footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button onClick={submit} loading={saving}>Salvar limite</Button></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <p className="text-sm text-muted">Orçamento de {MONTHS_PT[period.month - 1]} de {period.year}.</p>
        <Select label="Categoria de despesa" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} error={errors.categoryId} disabled={editing}>
          <option value="">Selecione…</option>
          {editing && <option value={budget.categoryId}>{budget.category?.name}</option>}
          {options.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <MoneyInput label="Limite do mês" value={amount} onChange={setAmount} error={errors.amount} />
        <button type="submit" className="hidden" />
      </form>
    </Modal>
  )
}

export default function Budgets() {
  const toast = useToast()
  const now = new Date()
  const [period, setPeriod] = useState({ year: now.getFullYear(), month: now.getMonth() + 1 })
  const prev = addMonths(period.year, period.month, -1)
  const { data, loading, error, reload } = useFetch(async () => {
    const [current, previous] = await Promise.all([budgetsApi.list(period), budgetsApi.list(prev)])
    return { current, previous }
  }, [period.year, period.month])
  const [editing, setEditing] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [busy, setBusy] = useState(false)
  const [copying, setCopying] = useState(false)

  const current = data?.current ?? []
  const previous = data?.previous ?? []
  const taken = new Set(current.map((b) => b.categoryId))
  const totalLimit = current.reduce((s, b) => s + toCents(b.amountLimit), 0)
  const totalSpent = current.reduce((s, b) => s + toCents(b.spentAmount), 0)
  const prevByCat = new Map(previous.map((b) => [b.categoryId, b]))
  const copyable = previous.filter((b) => !taken.has(b.categoryId))

  const copyFromPrevious = async () => {
    setCopying(true)
    try {
      await Promise.all(copyable.map((b) => budgetsApi.upsert({ categoryId: b.categoryId, month: period.month, year: period.year, amountLimit: b.amountLimit })))
      toast.success(`${copyable.length} limite(s) copiado(s) de ${MONTHS_PT[prev.month - 1]}.`)
      reload()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setCopying(false)
    }
  }

  const remove = async () => {
    setBusy(true)
    try {
      await budgetsApi.remove(toDelete.id)
      toast.success('Limite removido.')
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
        title="Orçamentos"
        description="Limite de gastos por categoria em cada mês. Só despesas efetivamente pagas e pendentes do mês entram na conta do que já foi usado."
        actions={<><MonthPicker {...period} onChange={setPeriod} /><Button icon={Plus} onClick={() => setEditing('new')}>Novo limite</Button></>}
      />

      {loading && !data ? <PageLoader /> : error ? <ErrorState message={error} onRetry={reload} /> : (
        <>
          <div className="mb-4 grid gap-3 sm:grid-cols-3">
            <StatCard label="Limite total do mês" value={brlCents(totalLimit)} />
            <StatCard label="Já usado" value={brlCents(totalSpent)} tone={totalSpent > totalLimit ? 'expense' : 'default'} />
            <StatCard label="Disponível" value={brlCents(totalLimit - totalSpent)} tone={totalLimit - totalSpent < 0 ? 'expense' : 'income'} />
          </div>

          {copyable.length > 0 && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-line bg-surface px-4 py-3 text-sm">
              <span>{MONTHS_PT[prev.month - 1]} tem {copyable.length} limite(s) que ainda não estão neste mês.</span>
              <Button size="sm" variant="secondary" icon={Copy} loading={copying} onClick={copyFromPrevious}>Copiar de {MONTHS_PT[prev.month - 1]}</Button>
            </div>
          )}

          {current.length === 0 ? (
            <Card><EmptyState icon={PiggyBank} title="Nenhum limite definido neste mês" description="Escolha uma categoria e quanto pretende gastar. Avisamos quando chegar a 80%." action={<Button icon={Plus} onClick={() => setEditing('new')}>Novo limite</Button>} /></Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {current.map((b) => {
                const tone = b.exceeded ? 'expense' : b.alert80 ? 'warn' : 'primary'
                const before = prevByCat.get(b.categoryId)
                return (
                  <Card key={b.id} className="p-5">
                    <div className="flex items-center gap-3">
                      <CategoryIcon name={b.category?.icon} color={b.category?.color} />
                      <h2 className="min-w-0 flex-1 truncate font-display text-lg font-bold">{b.category?.name}</h2>
                      {b.exceeded ? <Badge tone="expense">Limite ultrapassado</Badge> : b.alert80 ? <Badge tone="warn">Atenção: {Math.round(b.usagePercent)}%</Badge> : <Badge tone="neutral">{Math.round(b.usagePercent)}%</Badge>}
                    </div>
                    <div className="mt-4"><ProgressBar percent={b.usagePercent} tone={tone} label={`Uso do orçamento de ${b.category?.name}`} /></div>
                    <div className="num mt-2 flex justify-between text-sm">
                      <span>{brl(b.spentAmount)} <span className="text-muted">de {brl(b.amountLimit)}</span></span>
                      <span className={Number(b.remainingAmount) < 0 ? 'font-semibold text-expense' : 'text-muted'}>{Number(b.remainingAmount) < 0 ? `${brl(Math.abs(b.remainingAmount))} acima` : `${brl(b.remainingAmount)} livres`}</span>
                    </div>
                    {before && <p className="num mt-2 text-xs text-muted">{MONTHS_PT[prev.month - 1]}: {brl(before.spentAmount)} de {brl(before.amountLimit)} ({Math.round(before.usagePercent)}%)</p>}
                    <div className="mt-3 flex justify-end gap-1 border-t border-line pt-2">
                      <IconButton icon={Pencil} label="Editar limite" onClick={() => setEditing(b)} />
                      <IconButton icon={Trash2} tone="danger" label="Remover limite" onClick={() => setToDelete(b)} />
                    </div>
                  </Card>
                )
              })}
            </div>
          )}
        </>
      )}

      {editing && <BudgetForm budget={editing === 'new' ? null : editing} period={period} taken={taken} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload() }} />}
      <ConfirmDialog open={Boolean(toDelete)} onClose={() => setToDelete(null)} onConfirm={remove} loading={busy} title="Remover limite" confirmLabel="Remover" message={`Remover o limite de "${toDelete?.category?.name}" em ${MONTHS_PT[period.month - 1]}?`} />
    </>
  )
}
