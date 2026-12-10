import { useState } from 'react'
import { Button, Card, Input, PageHeader } from '../../components/ui'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { authApi, errorMessage } from '../../services/api'
import { fmtDateTime } from '../../utils/format'

export default function Profile() {
  const { user, setUser } = useAuth()
  const toast = useToast()
  const [form, setForm] = useState({
    name: user.name ?? '',
    email: user.email ?? '',
    phone: user.phone ?? '',
    birthDate: user.birthDate ? String(user.birthDate).slice(0, 10) : '',
  })
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})

  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '', confirm: '' })
  const [pwdErrors, setPwdErrors] = useState({})
  const [pwdSaving, setPwdSaving] = useState(false)

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const setP = (k) => (e) => setPwd((f) => ({ ...f, [k]: e.target.value }))

  const saveProfile = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.name.trim()) errs.name = 'Informe seu nome.'
    if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'Informe um e-mail válido.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    try {
      const updated = await authApi.updateMe({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || null,
        birthDate: form.birthDate || null,
      })
      setUser(updated)
      toast.success('Perfil atualizado.')
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const savePassword = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!pwd.currentPassword) errs.currentPassword = 'Informe a senha atual.'
    if (pwd.newPassword.length < 8) errs.newPassword = 'A nova senha precisa ter no mínimo 8 caracteres.'
    if (pwd.confirm !== pwd.newPassword) errs.confirm = 'As senhas não coincidem.'
    setPwdErrors(errs)
    if (Object.keys(errs).length) return
    setPwdSaving(true)
    try {
      await authApi.changePassword({ currentPassword: pwd.currentPassword, newPassword: pwd.newPassword })
      setPwd({ currentPassword: '', newPassword: '', confirm: '' })
      toast.success('Senha alterada.')
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setPwdSaving(false)
    }
  }

  return (
    <>
      <PageHeader title="Perfil" description={`Cadastro criado em ${fmtDateTime(user.createdAt)}.`} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-4 text-lg font-bold">Dados pessoais</h2>
          <form onSubmit={saveProfile} className="space-y-4" noValidate>
            <Input label="Nome completo" value={form.name} onChange={set('name')} error={errors.name} />
            <Input label="E-mail" type="email" value={form.email} onChange={set('email')} error={errors.email} hint="Também é o e-mail usado para entrar." />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Telefone" type="tel" value={form.phone} onChange={set('phone')} />
              <Input label="Nascimento" type="date" value={form.birthDate} onChange={set('birthDate')} />
            </div>
            <Button type="submit" loading={saving}>Salvar alterações</Button>
          </form>
        </Card>
        <Card className="p-5">
          <h2 className="mb-4 text-lg font-bold">Alterar senha</h2>
          <form onSubmit={savePassword} className="space-y-4" noValidate>
            <Input label="Senha atual" type="password" autoComplete="current-password" value={pwd.currentPassword} onChange={setP('currentPassword')} error={pwdErrors.currentPassword} />
            <Input label="Nova senha" type="password" autoComplete="new-password" value={pwd.newPassword} onChange={setP('newPassword')} error={pwdErrors.newPassword} hint="Mínimo de 8 caracteres." />
            <Input label="Confirmar nova senha" type="password" autoComplete="new-password" value={pwd.confirm} onChange={setP('confirm')} error={pwdErrors.confirm} />
            <Button type="submit" loading={pwdSaving}>Alterar senha</Button>
          </form>
        </Card>
      </div>
    </>
  )
}
