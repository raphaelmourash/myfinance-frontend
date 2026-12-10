import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { KeyRound } from 'lucide-react'
import AuthShell from '../../layouts/AuthShell'
import { Button, Input } from '../../components/ui'
import { authApi, errorMessage } from '../../services/api'
import { useToast } from '../../contexts/ToastContext'

/** Duas etapas na mesma tela: pedir o token (e-mail) e redefinir a senha (token + nova senha). */
export default function ForgotPassword() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [step, setStep] = useState(params.get('token') ? 'reset' : 'request')
  const [email, setEmail] = useState('')
  const [token, setToken] = useState(params.get('token') ?? '')
  const [password, setPassword] = useState('')
  const [info, setInfo] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const request = async (e) => {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError('Informe um e-mail válido.')
    setLoading(true)
    setError('')
    try {
      setInfo(await authApi.forgotPassword({ email }))
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const reset = async (e) => {
    e.preventDefault()
    if (!token.trim()) return setError('Cole o token de recuperação.')
    if (password.length < 8) return setError('A nova senha precisa ter no mínimo 8 caracteres.')
    setLoading(true)
    setError('')
    try {
      await authApi.resetPassword({ token: token.trim(), newPassword: password })
      toast.success('Senha redefinida. Entre com a nova senha.')
      navigate('/login', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title={step === 'request' ? 'Recuperar senha' : 'Definir nova senha'}
      subtitle={step === 'request' ? 'Informe seu e-mail para gerar um token de recuperação.' : 'Use o token recebido e escolha uma nova senha.'}
      footer={<Link to="/login" className="font-semibold text-primary hover:underline">Voltar para o login</Link>}
    >
      {error && <p className="mb-4 rounded-lg border border-expense/30 bg-expense-soft px-3 py-2 text-sm text-expense" role="alert">{error}</p>}

      {step === 'request' ? (
        <form onSubmit={request} className="space-y-4" noValidate>
          <Input label="E-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          <Button type="submit" size="lg" className="w-full" loading={loading}>Gerar token</Button>
          {info && (
            <div className="rounded-lg border border-line bg-surface-2 p-4 text-sm">
              <p>{info.message}</p>
              {/* O backend só devolve o token fora de produção (não há envio de e-mail). */}
              {info.resetToken && (
                <div className="mt-3 rounded-lg border border-dashed border-warn/50 bg-warn-soft p-3">
                  <p className="font-semibold text-warn">Ambiente de desenvolvimento</p>
                  <p className="mt-1 break-all font-mono text-xs">{info.resetToken}</p>
                  <Button size="sm" variant="secondary" className="mt-3" icon={KeyRound} onClick={() => { setToken(info.resetToken); setStep('reset') }}>
                    Usar este token
                  </Button>
                </div>
              )}
              <button type="button" onClick={() => setStep('reset')} className="mt-3 font-semibold text-primary hover:underline">Já tenho um token</button>
            </div>
          )}
        </form>
      ) : (
        <form onSubmit={reset} className="space-y-4" noValidate>
          <Input label="Token de recuperação" value={token} onChange={(e) => setToken(e.target.value)} className="font-mono" />
          <Input label="Nova senha" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} hint="Mínimo de 8 caracteres." />
          <Button type="submit" size="lg" className="w-full" loading={loading}>Redefinir senha</Button>
          <button type="button" onClick={() => setStep('request')} className="block w-full text-center text-sm font-semibold text-primary hover:underline">Pedir novo token</button>
        </form>
      )}
    </AuthShell>
  )
}
