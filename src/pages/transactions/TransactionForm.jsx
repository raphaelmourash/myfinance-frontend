import { useState } from 'react'
import { Button, Checkbox, Input, Modal, MoneyInput, Select, Textarea } from '../../components/ui'
import { useRefData } from '../../contexts/RefDataContext'
import { useToast } from '../../contexts/ToastContext'
import { errorMessage, transactionsApi } from '../../services/api'
import { todayStr } from '../../utils/format'

/**
 * Criação/edição de receita ou despesa.
 * A API só permite editar descrição, categoria, data e observações depois de criado;
 * valor e conta ficam travados (para alterar, cancele e crie outro lançamento).
 */
export default function TransactionForm({ kind, tx, onClose, onSaved }) {
  const toast = useToast()
  const { activeCategories, activeAccounts } = useRefData()
  const editing = Boolean(tx)
  const isIncome = kind === 'income'
  const categories = activeCategories.filter((c) => c.type === kind)

  const [form, setForm] = useState({
    description: tx?.description ?? '',
    amount: tx?.amount ?? '',
    categoryId: tx?.categoryId ? String(tx.categoryId) : '',
    accountId: tx?.accountId ? String(tx.accountId) : activeAccounts[0] ? String(activeAccounts[0].id) : '',
    transactionDate: tx?.transactionDate ?? todayStr(),
    notes: tx?.notes ?? '',
    settled: false,
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.description.trim()) errs.description = 'Informe uma descrição.' // RN023/RN031
    if (!editing && !(Number(form.amount) > 0)) errs.amount = 'O valor precisa ser maior que zero.' // RN024/RN032
    if (!form.categoryId) errs.categoryId = `Escolha uma categoria de ${isIncome ? 'receita' : 'despesa'}.`
    if (!editing && !form.accountId) errs.accountId = 'Escolha a conta.' // RN026
    if (!form.transactionDate) errs.transactionDate = 'Informe a data.'
    setErrors(errs)
    if (Object.keys(errs).length) return

    setSaving(true)
    try {
      if (editing) {
        await transactionsApi.update(tx.id, {
          description: form.description.trim(),
          categoryId: Number(form.categoryId),
          transactionDate: form.transactionDate,
          notes: form.notes.trim() || null,
        })
      } else {
        await transactionsApi.create({
          type: kind,
          description: form.description.trim(),
          amount: form.amount,
          categoryId: Number(form.categoryId),
          accountId: Number(form.accountId),
          transactionDate: form.transactionDate,
          status: form.settled ? 'paid' : 'pending',
          notes: form.notes.trim() || null,
        })
      }
      toast.success(editing ? 'Lançamento atualizado.' : isIncome ? 'Receita cadastrada.' : 'Despesa cadastrada.')
      onSaved()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const noRefs = categories.length === 0 || activeAccounts.length === 0

  return (
    <Modal
      open
      onClose={onClose}
      title={`${editing ? 'Editar' : 'Nova'} ${isIncome ? 'receita' : 'despesa'}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button onClick={submit} loading={saving} disabled={noRefs && !editing}>Salvar {isIncome ? 'receita' : 'despesa'}</Button>
        </>
      }
    >
      {noRefs && !editing && (
        <p className="mb-4 rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn">
          Para lançar, você precisa de pelo menos uma conta ativa e uma categoria de {isIncome ? 'receita' : 'despesa'}.
        </p>
      )}
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Input label="Descrição" value={form.description} onChange={set('description')} error={errors.description} placeholder={isIncome ? 'Ex.: Salário de dezembro' : 'Ex.: Conta de luz'} maxLength={180} />
        <div className="grid gap-4 sm:grid-cols-2">
          <MoneyInput label="Valor" value={form.amount} onChange={(v) => setForm((f) => ({ ...f, amount: v }))} error={errors.amount} disabled={editing} />
          <Input label={isIncome ? 'Data prevista / de recebimento' : 'Data de vencimento / pagamento'} type="date" value={form.transactionDate} onChange={set('transactionDate')} error={errors.transactionDate} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Categoria" value={form.categoryId} onChange={set('categoryId')} error={errors.categoryId}>
            <option value="">Selecione…</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <Select label="Conta" value={form.accountId} onChange={set('accountId')} error={errors.accountId} disabled={editing}>
            <option value="">Selecione…</option>
            {activeAccounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </Select>
        </div>
        {editing && <p className="text-xs text-muted">Valor e conta não podem ser alterados depois do lançamento. Se precisar, cancele este e crie outro.</p>}
        <Textarea label="Observações (opcional)" value={form.notes} onChange={set('notes')} />
        {!editing && (
          <Checkbox
            checked={form.settled}
            onChange={(e) => setForm((f) => ({ ...f, settled: e.target.checked }))}
            label={isIncome ? 'Já recebi — somar ao saldo da conta agora' : 'Já paguei — descontar do saldo da conta agora'}
          />
        )}
        <button type="submit" className="hidden" />
      </form>
    </Modal>
  )
}
