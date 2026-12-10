import { useMemo, useState } from 'react'
import { Ban, ChevronDown, ChevronRight, Plus, ShoppingBag } from 'lucide-react'
import { Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, IconButton, Input, Modal, MoneyInput, PageHeader, PageLoader, Select } from '../../components/ui'
import { useRefData } from '../../contexts/RefDataContext'
import { useToast } from '../../contexts/ToastContext'
import { useFetch } from '../../hooks/useFetch'
import { errorMessage, transactionsApi } from '../../services/api'
import { brl, brlCents, fmtDate, toCents, todayStr } from '../../utils/format'
import { TxStatusBadge } from '../transactions/shared'
import { baseDescription } from './cardUtils'

function splitPreview(totalStr, n) {
  const total = toCents(totalStr)
  const base = Math.floor(total / n)
  const rem = total % n
  return Array.from({ length: n }, (_, i) => base + (i < rem ? 1 : 0))
}

function PurchaseForm({ onClose, onSaved }) {
  const toast = useToast()
  const { activeCards, activeCategories } = useRefData()
  const categories = activeCategories.filter((c) => c.type === 'expense')
  const [form, setForm] = useState({
    cardId: activeCards[0] ? String(activeCards[0].id) : '',
    description: '',
    total: '',
    installments: '1',
    date: todayStr(),
    categoryId: '',
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const n = Number(form.installments)
  const validN = Number.isInteger(n) && n >= 1 && n <= 120
  const preview = validN && Number(form.total) > 0 ? splitPreview(form.total, n) : null

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.cardId) errs.cardId = 'Escolha o cartão.'
    if (!form.description.trim()) errs.description = 'Informe o que foi comprado.'
    if (!(Number(form.total) > 0)) errs.total = 'O valor total precisa ser maior que zero.' // RN052
    if (!validN) errs.installments = 'Use um número inteiro de parcelas (1 a 120).' // RN053
    if (!form.categoryId) errs.categoryId = 'Escolha a categoria.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    try {
      await transactionsApi.create({
        type: 'expense',
        creditCardId: Number(form.cardId),
        description: form.description.trim(),
        amount: form.total,
        totalInstallments: n,
        transactionDate: form.date,
        categoryId: Number(form.categoryId),
        status: 'pending', // entra na fatura em aberto; só vira "paga" quando a fatura for paga
      })
      toast.success(n > 1 ? `Compra registrada em ${n} parcelas.` : 'Compra registrada.')
      onSaved()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open onClose={onClose} title="Registrar compra no cartão" footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button onClick={submit} loading={saving} disabled={activeCards.length === 0}>Registrar compra</Button></>}>
      {activeCards.length === 0 && <p className="mb-4 rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn">Cadastre um cartão ativo em “Cartões de crédito” antes de registrar compras.</p>}
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Select label="Cartão" value={form.cardId} onChange={set('cardId')} error={errors.cardId}>
          <option value="">Selecione…</option>
          {activeCards.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <Input label="Descrição" value={form.description} onChange={set('description')} error={errors.description} placeholder="Ex.: Notebook" />
        <div className="grid gap-4 sm:grid-cols-2">
          <MoneyInput label="Valor total" value={form.total} onChange={(v) => setForm((f) => ({ ...f, total: v }))} error={errors.total} />
          <Input label="Parcelas" type="number" min={1} max={120} value={form.installments} onChange={set('installments')} error={errors.installments} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Data da compra" type="date" value={form.date} onChange={set('date')} />
          <Select label="Categoria" value={form.categoryId} onChange={set('categoryId')} error={errors.categoryId}>
            <option value="">Selecione…</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </div>
        {preview && n > 1 && (
          <p className="num rounded-lg bg-surface-2 px-3 py-2 text-sm text-muted">
            {n}× de {brlCents(preview[preview.length - 1])}{new Set(preview).size > 1 ? ` (as primeiras parcelas levam o centavo de diferença: ${brlCents(preview[0])})` : ''}
          </p>
        )}
        <button type="submit" className="hidden" />
      </form>
    </Modal>
  )
}

export default function Purchases() {
  const toast = useToast()
  const { cards, refresh } = useRefData()
  const { data, loading, error, reload } = useFetch(() => transactionsApi.list({ type: 'expense' }), [])
  const [creating, setCreating] = useState(false)
  const [open, setOpen] = useState(() => new Set())
  const [toCancel, setToCancel] = useState(null)
  const [busy, setBusy] = useState(false)
  const [cardFilter, setCardFilter] = useState('')

  // O backend gera uma despesa por parcela. Aqui agrupamos de volta por compra.
  const purchases = useMemo(() => {
    const map = new Map()
    for (const t of data ?? []) {
      if (!t.creditCardId) continue
      if (cardFilter && String(t.creditCardId) !== cardFilter) continue
      const total = t.totalInstallments ?? 1
      const key = `${t.creditCardId}|${baseDescription(t.description)}|${total}|${total > 1 ? '' : t.id}`
      const g = map.get(key) ?? { key, card: t.creditCard, description: baseDescription(t.description), total, installments: [], date: t.transactionDate }
      g.installments.push(t)
      if (t.transactionDate < g.date) g.date = t.transactionDate
      map.set(key, g)
    }
    return [...map.values()]
      .map((g) => {
        const sorted = [...g.installments].sort((a, b) => (a.installmentNumber ?? 0) - (b.installmentNumber ?? 0) || a.transactionDate.localeCompare(b.transactionDate))
        const live = sorted.filter((i) => i.status !== 'cancelled')
        return {
          ...g,
          installments: sorted,
          totalCents: live.reduce((s, i) => s + toCents(i.amount), 0),
          paidCount: live.filter((i) => i.status === 'paid').length,
          liveCount: live.length,
          cancelled: live.length === 0,
        }
      })
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [data, cardFilter])

  const cancelPurchase = async () => {
    setBusy(true)
    try {
      // RN057: cancela só as parcelas ainda não pagas; faturas já pagas ficam no histórico.
      const pending = toCancel.installments.filter((i) => i.status === 'pending')
      await Promise.all(pending.map((i) => transactionsApi.cancel(i.id)))
      toast.success(`${pending.length} parcela(s) cancelada(s).${toCancel.paidCount ? ` ${toCancel.paidCount} já paga(s) foram mantidas.` : ''}`)
      setToCancel(null)
      reload()
      refresh()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const toggle = (key) => setOpen((s) => { const n = new Set(s); if (n.has(key)) n.delete(key); else n.add(key); return n })

  return (
    <>
      <PageHeader title="Compras parceladas" description="Registre compras no cartão em quantas parcelas quiser. Cada parcela cai na fatura certa." actions={<Button icon={Plus} onClick={() => setCreating(true)}>Nova compra</Button>} />
      <div className="mb-4 max-w-xs">
        <Select label="Cartão" value={cardFilter} onChange={(e) => setCardFilter(e.target.value)}>
          <option value="">Todos os cartões</option>
          {cards.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
      </div>
      {loading ? <PageLoader /> : error ? <ErrorState message={error} onRetry={reload} /> : purchases.length === 0 ? (
        <Card><EmptyState icon={ShoppingBag} title="Nenhuma compra no cartão" description="Registre uma compra à vista ou parcelada para acompanhar a fatura e o limite comprometido." action={<Button icon={Plus} onClick={() => setCreating(true)}>Nova compra</Button>} /></Card>
      ) : (
        <Card className="divide-y divide-line">
          {purchases.map((p) => {
            const isOpen = open.has(p.key)
            return (
              <div key={p.key} className={p.cancelled ? 'opacity-60' : ''}>
                <div className="flex items-center gap-3 px-4 py-3">
                  <button onClick={() => toggle(p.key)} className="rounded-lg p-1 text-muted hover:bg-surface-2" aria-expanded={isOpen} aria-label={isOpen ? 'Recolher parcelas' : 'Ver parcelas'}>
                    {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{p.description}</p>
                    <p className="num text-xs text-muted">{p.card?.name ?? 'Cartão'} · {fmtDate(p.date)} · {p.total > 1 ? `${p.total} parcelas` : 'à vista'}</p>
                  </div>
                  <div className="hidden text-right text-xs text-muted sm:block">
                    <p>{p.paidCount} de {p.liveCount} pagas</p>
                  </div>
                  <span className={`num font-semibold ${p.cancelled ? 'line-through' : ''}`}>{brlCents(p.totalCents)}</span>
                  {p.cancelled ? <Badge>Cancelada</Badge> : <IconButton icon={Ban} label="Cancelar compra" tone="danger" disabled={p.installments.every((i) => i.status !== 'pending')} onClick={() => setToCancel(p)} />}
                </div>
                {isOpen && (
                  <ul className="border-t border-line bg-surface-2/50 px-4 py-2">
                    {p.installments.map((i) => (
                      <li key={i.id} className="flex items-center justify-between gap-3 py-1.5 text-sm">
                        <span className="num text-muted">{p.total > 1 ? `${i.installmentNumber}/${p.total}` : 'Única'} · {fmtDate(i.transactionDate)}</span>
                        <span className="flex items-center gap-3"><span className="num font-medium">{brl(i.amount)}</span><TxStatusBadge tx={i} /></span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )
          })}
        </Card>
      )}
      {creating && <PurchaseForm onClose={() => setCreating(false)} onSaved={() => { setCreating(false); reload(); refresh() }} />}
      <ConfirmDialog
        open={Boolean(toCancel)}
        onClose={() => setToCancel(null)}
        onConfirm={cancelPurchase}
        loading={busy}
        title="Cancelar compra"
        confirmLabel="Cancelar compra"
        message={`Cancelar as parcelas pendentes de "${toCancel?.description}"? Parcelas de faturas já pagas continuam no histórico.`}
      />
    </>
  )
}
