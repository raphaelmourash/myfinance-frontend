import { useState } from 'react'
import { Plus } from 'lucide-react'
import CategoryIcon, { CATEGORY_ICONS } from '../../components/CategoryIcon'
import { Badge, Button, Card, Input, Modal, PageHeader, PageLoader, Select } from '../../components/ui'
import { useToast } from '../../contexts/ToastContext'
import { useFetch } from '../../hooks/useFetch'
import { adminApi, categoriesApi, errorMessage } from '../../services/api'
import { CATEGORY_COLORS } from '../../utils/constants'

function DefaultCategoryForm({ onClose, onSaved }) {
  const toast = useToast()
  const [form, setForm] = useState({ name: '', type: 'expense', color: CATEGORY_COLORS[6], icon: 'tag' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) return setError('Informe o nome da categoria.')
    setSaving(true)
    try {
      await adminApi.createDefaultCategory({ ...form, name: form.name.trim() })
      toast.success('Categoria padrão criada. Todos os usuários já podem usá-la.')
      onSaved()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open onClose={onClose} title="Nova categoria padrão" footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button onClick={submit} loading={saving}>Criar categoria</Button></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Input label="Nome" value={form.name} onChange={(e) => { setForm({ ...form, name: e.target.value }); setError('') }} error={error} />
        <Select label="Tipo" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
          <option value="expense">Despesa</option>
          <option value="income">Receita</option>
        </Select>
        <fieldset>
          <legend className="mb-1.5 text-[13px] font-semibold">Cor</legend>
          <div className="flex flex-wrap gap-2">
            {CATEGORY_COLORS.map((c) => (
              <button key={c} type="button" aria-label={`Cor ${c}`} aria-pressed={form.color === c} onClick={() => setForm({ ...form, color: c })} className={`h-8 w-8 rounded-full ring-offset-2 ring-offset-surface ${form.color === c ? 'ring-2 ring-ink' : ''}`} style={{ background: c }} />
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-1.5 text-[13px] font-semibold">Ícone</legend>
          <div className="flex flex-wrap gap-2">
            {Object.keys(CATEGORY_ICONS).map((n) => (
              <button key={n} type="button" aria-label={`Ícone ${n}`} aria-pressed={form.icon === n} onClick={() => setForm({ ...form, icon: n })} className={`rounded-lg p-0.5 ${form.icon === n ? 'ring-2 ring-primary' : ''}`}>
                <CategoryIcon name={n} color={form.color} />
              </button>
            ))}
          </div>
        </fieldset>
        <button type="submit" className="hidden" />
      </form>
    </Modal>
  )
}

export default function AdminCategories() {
  const { data, loading, reload } = useFetch(() => categoriesApi.list(), [])
  const [creating, setCreating] = useState(false)
  const defaults = (data ?? []).filter((c) => c.isDefault)

  if (loading) return <PageLoader />
  return (
    <>
      <PageHeader title="Categorias padrão" description="Ficam disponíveis para todos os usuários e não podem ser alteradas por eles." actions={<Button icon={Plus} onClick={() => setCreating(true)}>Nova categoria padrão</Button>} />
      <div className="grid gap-4 md:grid-cols-2">
        {[{ type: 'expense', title: 'Despesas' }, { type: 'income', title: 'Receitas' }].map(({ type, title }) => (
          <Card key={type} className="p-5">
            <h2 className="mb-3 font-display text-lg font-bold">{title}</h2>
            <ul className="divide-y divide-line">
              {defaults.filter((c) => c.type === type).map((c) => (
                <li key={c.id} className="flex items-center gap-3 py-2.5">
                  <CategoryIcon name={c.icon} color={c.color} />
                  <span className="flex-1 font-medium">{c.name}</span>
                  <Badge>Padrão</Badge>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
      {creating && <DefaultCategoryForm onClose={() => setCreating(false)} onSaved={() => { setCreating(false); reload() }} />}
    </>
  )
}
