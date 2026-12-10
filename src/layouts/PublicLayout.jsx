import { Link, Outlet } from 'react-router-dom'
import { Moon, Sun } from 'lucide-react'
import Logo from '../components/Logo'
import { Button } from '../components/ui'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'

export default function PublicLayout() {
  const { user } = useAuth()
  const { theme, toggle } = useTheme()
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b border-line bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" aria-label="MyFinance — página inicial"><Logo tone="dark" /></Link>
          <div className="flex items-center gap-2">
            <button onClick={toggle} className="rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-ink" aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}>
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            {user ? (
              <Link to="/app"><Button size="sm">Abrir meu painel</Button></Link>
            ) : (
              <>
                <Link to="/login" className="hidden sm:block"><Button size="sm" variant="ghost">Entrar</Button></Link>
                <Link to="/cadastro"><Button size="sm">Criar conta grátis</Button></Link>
              </>
            )}
          </div>
        </div>
      </header>
      <Outlet />
      <footer className="border-t border-line py-8 text-center text-sm text-muted">
        <p>MyFinance — sua vida financeira organizada em um só lugar.</p>
      </footer>
    </div>
  )
}
