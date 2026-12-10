import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthShell from '../../layouts/AuthShell'
import { Button, Input } from '../../components/ui'
import { useAuth } from '../../contexts/AuthContext'
import { errorMessage } from '../../services/api'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', phone: '', birthDate: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const validate = () => {
    const errs = {}
    if (!form.name.trim()) errs.name = 'Informe seu nome completo.'
    if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'Informe um e-mail válido.'
    if (form.password.length < 8) errs.password = 'A senha precisa ter no mínimo 8 caracteres.' // RN002
    if (form.confirm !== form.password) errs.confirm = 'As senhas não coincidem.'
    return errs
  }

  const submit = async (e) => {
    e.preventDefault()
    const errs = validate()
    setErrors(errs)
    if (Object.keys(errs).length) return
    setLoading(true)
    setServerError('')
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim() || null,
        birthDate: form.birthDate || null,
      })
      navigate('/app', { replace: true })
    } catch (err) {
      setServerError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title="Crie sua conta"
      subtitle="Leva menos de um minuto. Depois é só cadastrar sua primeira conta."
      footer={<>Já tem conta? <Link to="/login" className="font-semibold text-primary hover:underline">Entrar</Link></>}
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        {serverError && <p className="rounded-lg border border-expense/30 bg-expense-soft px-3 py-2 text-sm text-expense" role="alert">{serverError}</p>}
        <Input label="Nome completo" autoComplete="name" value={form.name} onChange={set('name')} error={errors.name} />
        <Input label="E-mail" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Senha" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} error={errors.password} hint="Mínimo de 8 caracteres." />
          <Input label="Confirmar senha" type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Telefone (opcional)" type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} />
          <Input label="Nascimento (opcional)" type="date" value={form.birthDate} onChange={set('birthDate')} />
        </div>
        <Button type="submit" size="lg" className="w-full" loading={loading}>Criar conta</Button>
      </form>
    </AuthShell>
  )
}
