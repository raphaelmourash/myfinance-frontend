import { useState } from 'react'
import { Ban, Lock, Pencil, Plus, Power, Trash2 } from 'lucide-react'
import CategoryIcon, { CATEGORY_ICONS } from '../../components/CategoryIcon'
import { Badge, Button, Card, ConfirmDialog, EmptyState, IconButton, Input, Modal, PageHeader, PageLoader, Select, Tabs } from '../../components/ui'
import { useRefData } from '../../contexts/RefDataContext'
import { useToast } from '../../contexts/ToastContext'
import { categoriesApi, errorMessage } from '../../services/api'
import { CATEGORY_COLORS } from '../../utils/constants'

function CategoryForm({ category, defaultType, onClose, onSaved }) {
  const toast = useToast()
  const editing = Boolean(category)
  const [form, setForm] = useState({
    name: category?.name ?? '',
    type: category?.type ?? defaultType,
    color: category?.color ?? CATEGORY_COLORS[6],
    icon: category?.icon ?? 'tag',
  })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) return setError('Informe o nome da categoria.')
    setSaving(true)
    try {
      if (editing) await categoriesApi.update(category.id, { name: form.name.trim(), color: form.color, icon: form.icon })
      else await categoriesApi.create({ name: form.name.trim(), type: form.type, color: form.color, icon: form.icon })
      toast.success(editing ? 'Categoria atualizada.' : 'Categoria criada.')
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
      title={editing ? 'Editar categoria' : 'Nova categoria'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button onClick={submit} loading={saving}>Salvar categoria</Button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Input label="Nome" value={form.name} onChange={(e) => { setForm({ ...form, name: e.target.value }); setError('') }} error={error} placeholder="Ex.: Pets" />
        <Select label="Tipo" value={form.type} disabled={editing} onChange={(e) => setForm({ ...form, type: e.target.value })} hint={editing ? 'O tipo não pode ser alterado depois de criada.' : undefined}>
          <option value="expense">Despesa</option>
          <option value="income">Receita</option>
        </Select>
        <fieldset>
          <legend className="mb-1.5 text-[13px] font-semibold">Cor</legend>
          <div className="flex flex-wrap gap-2">
            {CATEGORY_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setForm({ ...form, color: c })}
                aria-label={`Cor ${c}`}
                aria-pressed={form.color === c}
                className={`h-8 w-8 rounded-full ring-offset-2 ring-offset-surface transition ${form.color === c ? 'ring-2 ring-ink' : 'hover:scale-110'}`}
                style={{ background: c }}
              />
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-1.5 text-[13px] font-semibold">Ícone</legend>
          <div className="flex flex-wrap gap-2">
            {Object.keys(CATEGORY_ICONS).map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => setForm({ ...form, icon: name })}
                aria-label={`Ícone ${name}`}
                aria-pressed={form.icon === name}
                className={`rounded-lg p-0.5 ${form.icon === name ? 'ring-2 ring-primary' : 'hover:bg-surface-2'}`}
              >
                <CategoryIcon name={name} color={form.color} />
              </button>
            ))}
          </div>
        </fieldset>
        <button type="submit" className="hidden" />
      </form>
    </Modal>
  )
}

export default function Categories() {
  const { categories, loading, refresh } = useRefData()
  const toast = useToast()
  const [tab, setTab] = useState('expense')
  const [editing, setEditing] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [busy, setBusy] = useState(false)

  const list = categories.filter((c) => c.type === tab)

  const toggle = async (cat) => {
    const inactive = cat.status === 'inactive'
    try {
      await categoriesApi.update(cat.id, { status: inactive ? 'active' : 'inactive' })
      toast.success(inactive ? 'Categoria reativada.' : 'Categoria desativada.')
      refresh()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  const remove = async () => {
    setBusy(true)
    try {
      const res = await categoriesApi.remove(toDelete.id)
      toast.success(res.deactivated ? 'Categoria já usada em lançamentos: foi desativada para preservar o histórico.' : 'Categoria excluída.')
      setToDelete(null)
      refresh()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <PageLoader />

  return (
    <>
      <PageHeader
        title="Categorias"
        description="Organizam suas receitas e despesas. As categorias padrão não podem ser alteradas, mas você pode criar as suas."
        actions={<Button icon={Plus} onClick={() => setEditing('new')}>Nova categoria</Button>}
      />
      <Tabs tabs={[{ value: 'expense', label: 'Despesas' }, { value: 'income', label: 'Receitas' }]} value={tab} onChange={setTab} />

      <Card>
        {list.length === 0 ? (
          <EmptyState title="Nenhuma categoria aqui ainda" description="Crie uma categoria personalizada para organizar melhor seus lançamentos." />
        ) : (
          <ul className="divide-y divide-line">
            {list.map((cat) => {
              const inactive = cat.status === 'inactive'
              return (
                <li key={cat.id} className={`flex items-center gap-3 px-4 py-3 ${inactive ? 'opacity-60' : ''}`}>
                  <CategoryIcon name={cat.icon} color={cat.color} />
                  <span className="min-w-0 flex-1 truncate font-medium">{cat.name}</span>
                  {cat.isDefault && <Badge><Lock className="h-3 w-3" aria-hidden /> Padrão</Badge>}
                  {inactive && <Badge>Desativada</Badge>}
                  {!cat.isDefault && (
                    <span className="flex items-center">
                      <IconButton icon={Pencil} label="Editar categoria" onClick={() => setEditing(cat)} />
                      <IconButton icon={inactive ? Power : Ban} label={inactive ? 'Reativar categoria' : 'Desativar categoria'} onClick={() => toggle(cat)} />
                      <IconButton icon={Trash2} label="Excluir categoria" tone="danger" onClick={() => setToDelete(cat)} />
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </Card>

      {editing && <CategoryForm category={editing === 'new' ? null : editing} defaultType={tab} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); refresh() }} />}
      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={remove}
        loading={busy}
        title="Excluir categoria"
        confirmLabel="Excluir"
        message={`Excluir "${toDelete?.name}"? Se ela já tiver lançamentos, será apenas desativada para preservar o histórico.`}
      />
    </>
  )
}
