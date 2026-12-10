import { useEffect, useMemo, useState } from 'react'
import { CheckCircle2, ChevronDown, ChevronRight, CreditCard, Receipt } from 'lucide-react'
import { Badge, Button, Card, EmptyState, ErrorState, Input, Modal, PageHeader, PageLoader, Select, StatCard } from '../../components/ui'
import { useRefData } from '../../contexts/RefDataContext'
import { useToast } from '../../contexts/ToastContext'
import { useFetch } from '../../hooks/useFetch'
import { cardsApi, errorMessage } from '../../services/api'
import { brl, brlCents, fmtDate, MONTHS_PT, todayStr, toCents } from '../../utils/format'
import { TxStatusBadge } from '../transactions/shared'
import { groupInvoices } from './cardUtils'

function PayDialog({ card, openAmount, onClose, onPaid }) {
  const toast = useToast()
  const { activeAccounts, activeCategories, refresh } = useRefData()
  const categories = activeCategories.filter((c) => c.type === 'expense')
  const [accountId, setAccountId] = useState(activeAccounts[0] ? String(activeAccounts[0].id) : '')
  const [categoryId, setCategoryId] = useState(String((categories.find((c) => /conta|servi/i.test(c.name)) ?? categories[0])?.id ?? ''))
  const [paymentDate, setPaymentDate] = useState(todayStr())
  const [saving, setSaving] = useState(false)

  const pay = async () => {
    if (!accountId) return toast.error('Escolha a conta de pagamento.')
    setSaving(true)
    try {
      await cardsApi.payInvoice(card.id, { accountId: Number(accountId), categoryId: categoryId ? Number(categoryId) : undefined, paymentDate })
      toast.success('Fatura paga. O saldo da conta foi atualizado.')
      refresh()
      onPaid()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open onClose={onClose} title={`Pagar fatura — ${card.name}`} footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button onClick={pay} loading={saving}>Pagar {brl(openAmount)}</Button></>}>
      <div className="space-y-4">
        <p className="text-sm text-muted">Todas as compras em aberto deste cartão serão quitadas de uma vez e o valor sai da conta escolhida.</p>
        <Select label="Pagar com a conta" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
          <option value="">Selecione…</option>
          {activeAccounts.map((a) => <option key={a.id} value={a.id}>{a.name} — {brl(a.currentBalance)}</option>)}
        </Select>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Data do pagamento" type="date" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} />
          <Select label="Categoria do pagamento" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </div>
      </div>
    </Modal>
  )
}

export default function Invoices() {
  const { cards, loading: loadingRef } = useRefData()
  const [cardId, setCardId] = useState('')
  const [paying, setPaying] = useState(false)
  const [open, setOpen] = useState(() => new Set())

  useEffect(() => {
    if (!cardId && cards.length) setCardId(String(cards[0].id))
  }, [cards, cardId])

  const { data, loading, error, reload } = useFetch(() => cardsApi.invoices(cardId), [cardId], { enabled: Boolean(cardId) })

  const invoices = useMemo(() => (data ? groupInvoices(data.transactions, data.card) : []), [data])
  const currentKey = useMemo(() => invoices.filter((i) => !i.paid).map((i) => i.key).sort()[0], [invoices])
  const toggle = (key) => setOpen((s) => { const n = new Set(s); if (n.has(key)) n.delete(key); else n.add(key); return n })

  if (loadingRef) return <PageLoader />
  if (cards.length === 0) {
    return (
      <>
        <PageHeader title="Faturas" />
        <Card><EmptyState icon={CreditCard} title="Cadastre um cartão primeiro" description="Depois de cadastrar o cartão e registrar compras, as faturas aparecem aqui." /></Card>
      </>
    )
  }

  const limit = data ? toCents(data.card.creditLimit) : 0
  const openC = data ? toCents(data.invoice.openAmount) : 0

  return (
    <>
      <PageHeader
        title="Faturas"
        description="Compras agrupadas pela data de fechamento. Pagar a fatura tira o valor da conta sem contar as compras de novo como despesa."
        actions={<Select aria-label="Cartão" value={cardId} onChange={(e) => setCardId(e.target.value)} wrapperClassName="min-w-[12rem]">{cards.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>}
      />
      {loading && !data ? <PageLoader /> : error ? <ErrorState message={error} onRetry={reload} /> : data && (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Em aberto" value={brl(data.invoice.openAmount)} tone={openC > 0 ? 'warn' : 'default'} />
            <StatCard label="Já pago" value={brl(data.invoice.paidAmount)} tone="income" />
            <StatCard label="Limite total" value={brl(data.card.creditLimit)} />
            <StatCard label="Limite disponível" value={brlCents(limit - openC)} hint="Limite menos o valor em aberto" />
          </div>

          {openC > 0 && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-brand px-5 py-4 text-brand-ink">
              <div>
                <p className="text-sm text-white/65">Para pagar</p>
                <p className="num font-display text-2xl font-extrabold">{brl(data.invoice.openAmount)}</p>
              </div>
              <Button variant="secondary" icon={CheckCircle2} onClick={() => setPaying(true)}>Pagar fatura</Button>
            </div>
          )}

          {invoices.length === 0 ? (
            <Card><EmptyState icon={Receipt} title="Nenhuma compra neste cartão" description="Registre compras em “Compras parceladas” para ver as faturas." /></Card>
          ) : (
            <Card className="divide-y divide-line">
              {invoices.map((inv) => {
                const isOpen = open.has(inv.key) || inv.key === currentKey
                return (
                  <div key={inv.key}>
                    <button onClick={() => toggle(inv.key)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-surface-2/60" aria-expanded={isOpen}>
                      {isOpen ? <ChevronDown className="h-4 w-4 text-muted" /> : <ChevronRight className="h-4 w-4 text-muted" />}
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">Fatura de {MONTHS_PT[inv.month - 1]} de {inv.year}</p>
                        <p className="num text-xs text-muted">Fecha {fmtDate(inv.closingDate)} · vence {fmtDate(inv.dueDate)} · {inv.items.length} lançamento(s)</p>
                      </div>
                      <Badge tone={inv.paid ? 'income' : inv.dueDate < todayStr() ? 'expense' : 'warn'}>{inv.paid ? 'Paga' : inv.dueDate < todayStr() ? 'Vencida' : 'Em aberto'}</Badge>
                      <span className="num font-semibold">{brlCents(inv.totalCents)}</span>
                    </button>
                    {isOpen && (
                      <ul className="border-t border-line bg-surface-2/50 px-4 py-2">
                        {inv.items.map((t) => (
                          <li key={t.id} className="flex items-center justify-between gap-3 py-1.5 text-sm">
                            <span className="min-w-0 truncate">
                              <span className="num text-muted">{fmtDate(t.transactionDate)}</span> · {t.description}
                            </span>
                            <span className="flex shrink-0 items-center gap-3"><span className="num font-medium">{brl(t.amount)}</span><TxStatusBadge tx={t} /></span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )
              })}
            </Card>
          )}
        </>
      )}
      {paying && data && <PayDialog card={data.card} openAmount={data.invoice.openAmount} onClose={() => setPaying(false)} onPaid={() => { setPaying(false); reload() }} />}
    </>
  )
}
