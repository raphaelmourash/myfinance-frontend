import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthShell from '../../layouts/AuthShell'
import { Button, Input } from '../../components/ui'
import { useAuth } from '../../contexts/AuthContext'
import { errorMessage } from '../../services/api'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'Informe um e-mail válido.'
    if (!form.password) errs.password = 'Informe sua senha.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setLoading(true)
    setServerError('')
    try {
      await login(form.email, form.password)
      navigate(location.state?.from || '/app', { replace: true })
    } catch (err) {
      setServerError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title="Entrar no MyFinance"
      subtitle="Use seu e-mail e senha para acessar suas finanças."
      footer={<>Ainda não tem conta? <Link to="/cadastro" className="font-semibold text-primary hover:underline">Criar conta grátis</Link></>}
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        {serverError && <p className="rounded-lg border border-expense/30 bg-expense-soft px-3 py-2 text-sm text-expense" role="alert">{serverError}</p>}
        <Input label="E-mail" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} placeholder="voce@exemplo.com" />
        <Input label="Senha" type="password" autoComplete="current-password" value={form.password} onChange={set('password')} error={errors.password} />
        <div className="text-right text-sm">
          <Link to="/recuperar-senha" className="font-medium text-primary hover:underline">Esqueci minha senha</Link>
        </div>
        <Button type="submit" size="lg" className="w-full" loading={loading}>Entrar</Button>
      </form>
    </AuthShell>
  )
}
