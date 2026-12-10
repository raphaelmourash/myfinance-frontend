import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Download, Moon, Sun, Trash2 } from 'lucide-react'
import { Button, Card, Input, Modal, PageHeader } from '../../components/ui'
import { useAuth } from '../../contexts/AuthContext'
import { useTheme } from '../../contexts/ThemeContext'
import { useToast } from '../../contexts/ToastContext'
import { authApi, errorMessage, reportsApi } from '../../services/api'
import { downloadBlob } from '../../utils/format'

export default function Settings() {
  const { theme, setTheme } = useTheme()
  const { logout } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [exporting, setExporting] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [deleting, setDeleting] = useState(false)

  const exportData = async () => {
    setExporting(true)
    try {
      downloadBlob(await reportsApi.exportCsv({}), 'myfinance-meus-dados.csv')
      toast.success('Exportação concluída.')
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setExporting(false)
    }
  }

  const deleteAccount = async () => {
    setDeleting(true)
    try {
      await authApi.deleteAccount({ password })
      toast.success('Conta desativada e dados pessoais anonimizados.')
      logout()
      navigate('/', { replace: true })
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <PageHeader title="Configurações" description="Aparência e controle dos seus dados." />
      <div className="grid max-w-3xl gap-6">
        <Card className="p-5">
          <h2 className="text-lg font-bold">Aparência</h2>
          <p className="mt-1 text-sm text-muted">Escolha o tema da interface. A escolha fica salva neste navegador.</p>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:max-w-sm">
            {[
              { value: 'light', label: 'Claro', icon: Sun },
              { value: 'dark', label: 'Escuro', icon: Moon },
            ].map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                onClick={() => setTheme(value)}
                aria-pressed={theme === value}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${theme === value ? 'border-primary bg-primary-soft text-primary' : 'border-line hover:bg-surface-2'}`}
              >
                <Icon className="h-4 w-4" aria-hidden /> {label}
              </button>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-lg font-bold">Seus dados (LGPD)</h2>
          <p className="mt-1 text-sm text-muted">Você pode levar uma cópia dos seus lançamentos ou pedir o encerramento da conta.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button variant="secondary" icon={Download} loading={exporting} onClick={exportData}>Exportar meus lançamentos (CSV)</Button>
            <Button variant="danger" icon={Trash2} onClick={() => setConfirmOpen(true)}>Excluir minha conta</Button>
          </div>
        </Card>
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Excluir minha conta"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmOpen(false)}>Voltar</Button>
            <Button variant="danger" loading={deleting} disabled={!password} onClick={deleteAccount}>Excluir conta</Button>
          </>
        }
      >
        <p className="mb-4 text-sm text-muted">
          Sua conta será desativada e seus dados pessoais (nome, e-mail, telefone, nascimento) serão anonimizados.
          Registros financeiros podem ser mantidos conforme obrigações legais. Esta ação não pode ser desfeita.
        </p>
        <Input label="Confirme com sua senha" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
      </Modal>
    </>
  )
}
