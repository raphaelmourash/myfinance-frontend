import { useState } from 'react'
import { Ban, CreditCard, Pencil, Plus, Power } from 'lucide-react'
import { Badge, Button, Card, EmptyState, ErrorState, IconButton, Input, Modal, MoneyInput, PageHeader, PageLoader, ProgressBar } from '../../components/ui'
import { useRefData } from '../../contexts/RefDataContext'
import { useToast } from '../../contexts/ToastContext'
import { useFetch } from '../../hooks/useFetch'
import { cardsApi, errorMessage } from '../../services/api'
import { brl, fromCents, toCents } from '../../utils/format'

function CardForm({ card, onClose, onSaved }) {
  const toast = useToast()
  const editing = Boolean(card)
  const [form, setForm] = useState({ name: card?.name ?? '', creditLimit: card?.creditLimit ?? '', closingDay: String(card?.closingDay ?? 5), dueDay: String(card?.dueDay ?? 12) })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const validDay = (v) => Number.isInteger(Number(v)) && Number(v) >= 1 && Number(v) <= 31

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.name.trim()) errs.name = 'Informe o nome do cartão.'
    if (!(Number(form.creditLimit) > 0)) errs.creditLimit = 'O limite precisa ser maior que zero.' // RN045
    if (!validDay(form.closingDay)) errs.closingDay = 'Use um dia de 1 a 31.' // RN046
    if (!validDay(form.dueDay)) errs.dueDay = 'Use um dia de 1 a 31.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    try {
      if (editing) {
        // Envia só o que mudou.
        const body = {}
        if (form.name.trim() !== card.name) body.name = form.name.trim()
        if (toCents(form.creditLimit) !== toCents(card.creditLimit)) body.creditLimit = form.creditLimit
        if (Number(form.closingDay) !== card.closingDay) body.closingDay = Number(form.closingDay)
        if (Number(form.dueDay) !== card.dueDay) body.dueDay = Number(form.dueDay)
        if (Object.keys(body).length) await cardsApi.update(card.id, body)
      } else {
        await cardsApi.create({ name: form.name.trim(), creditLimit: form.creditLimit, closingDay: Number(form.closingDay), dueDay: Number(form.dueDay) })
      }
      toast.success(editing ? 'Cartão atualizado.' : 'Cartão cadastrado.')
      onSaved()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open onClose={onClose} title={editing ? 'Editar cartão' : 'Novo cartão'} footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button onClick={submit} loading={saving}>Salvar cartão</Button></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Input label="Nome do cartão" value={form.name} onChange={set('name')} error={errors.name} placeholder="Ex.: Nubank Platinum" />
        <MoneyInput label="Limite total" value={form.creditLimit} onChange={(v) => setForm((f) => ({ ...f, creditLimit: v }))} error={errors.creditLimit} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Dia de fechamento" type="number" min={1} max={31} value={form.closingDay} onChange={set('closingDay')} error={errors.closingDay} hint="Compras depois deste dia vão para a próxima fatura." />
          <Input label="Dia de vencimento" type="number" min={1} max={31} value={form.dueDay} onChange={set('dueDay')} error={errors.dueDay} />
        </div>
        <button type="submit" className="hidden" />
      </form>
    </Modal>
  )
}

export default function CreditCards() {
  const toast = useToast()
  const { refresh } = useRefData()
  // Para cada cartão busca o resumo de fatura: o valor em aberto é o "limite comprometido" (RN049).
  const { data, loading, error, reload } = useFetch(async () => {
    const cards = await cardsApi.list()
    const sums = await Promise.all(cards.map((c) => cardsApi.invoices(c.id).catch(() => null)))
    return cards.map((c, i) => ({ ...c, open: sums[i]?.invoice.openAmount ?? '0.00' }))
  }, [])
  const [editing, setEditing] = useState(null)

  const toggle = async (c) => {
    try {
      await cardsApi.update(c.id, { status: c.status === 'active' ? 'inactive' : 'active' })
      toast.success(c.status === 'active' ? 'Cartão desativado.' : 'Cartão reativado.')
      reload()
      refresh()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <>
      <PageHeader title="Cartões de crédito" description="Limite, fechamento e vencimento de cada cartão. As compras e parcelas ficam em “Compras parceladas” e “Faturas”." actions={<Button icon={Plus} onClick={() => setEditing('new')}>Novo cartão</Button>} />
      {loading ? <PageLoader /> : error ? <ErrorState message={error} onRetry={reload} /> : data.length === 0 ? (
        <Card><EmptyState icon={CreditCard} title="Nenhum cartão cadastrado" description="Cadastre o limite e as datas de fechamento e vencimento para acompanhar a fatura." action={<Button icon={Plus} onClick={() => setEditing('new')}>Novo cartão</Button>} /></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.map((c) => {
            const limit = toCents(c.creditLimit)
            const used = toCents(c.open)
            const available = limit - used
            const pct = limit > 0 ? (used / limit) * 100 : 0
            const inactive = c.status !== 'active'
            return (
              <Card key={c.id} className={`p-5 ${inactive ? 'opacity-70' : ''}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="truncate font-display text-lg font-bold">{c.name}</h2>
                    <p className="text-sm text-muted">Fecha dia {c.closingDay} · vence dia {c.dueDay}</p>
                  </div>
                  {inactive && <Badge>Inativo</Badge>}
                </div>
                <p className="mt-4 text-[13px] text-muted">Limite disponível</p>
                <p className={`num font-display text-3xl font-extrabold ${available < 0 ? 'text-expense' : ''}`}>{brl(fromCents(available))}</p>
                <div className="mt-3"><ProgressBar percent={pct} tone={pct >= 90 ? 'expense' : pct >= 80 ? 'warn' : 'primary'} label={`Limite comprometido do cartão ${c.name}`} /></div>
                <p className="num mt-1.5 flex justify-between text-xs text-muted"><span>Comprometido {brl(c.open)}</span><span>Limite {brl(c.creditLimit)}</span></p>
                <div className="mt-4 flex justify-end gap-1 border-t border-line pt-2">
                  <IconButton icon={Pencil} label="Editar cartão" onClick={() => setEditing(c)} />
                  <IconButton icon={inactive ? Power : Ban} label={inactive ? 'Reativar cartão' : 'Desativar cartão'} onClick={() => toggle(c)} />
                </div>
              </Card>
            )
          })}
        </div>
      )}
      {editing && <CardForm card={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); refresh() }} />}
    </>
  )
}
