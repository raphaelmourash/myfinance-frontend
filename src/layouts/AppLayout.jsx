import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowLeftRight, BarChart3, Banknote, CreditCard, FileText, Gauge, LogOut, Menu, Moon, PiggyBank, Receipt,
  Repeat, Settings, ShieldCheck, ShoppingBag, Sun, Tag, Target, TrendingDown, TrendingUp, User, Users, Wallet, X,
} from 'lucide-react'
import Logo from '../components/Logo'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'
import { RefDataProvider } from '../contexts/RefDataContext'

const NAV = [
  { title: null, items: [{ to: '/app', label: 'Dashboard', icon: Gauge, end: true }] },
  {
    title: 'Movimentações',
    items: [
      { to: '/app/receitas', label: 'Receitas', icon: TrendingUp },
      { to: '/app/despesas', label: 'Despesas', icon: TrendingDown },
      { to: '/app/transferencias', label: 'Transferências', icon: ArrowLeftRight },
      { to: '/app/recorrentes', label: 'Despesas recorrentes', icon: Repeat },
    ],
  },
  {
    title: 'Cartões',
    items: [
      { to: '/app/cartoes', label: 'Cartões de crédito', icon: CreditCard },
      { to: '/app/compras', label: 'Compras parceladas', icon: ShoppingBag },
      { to: '/app/faturas', label: 'Faturas', icon: Receipt },
    ],
  },
  {
    title: 'Planejamento',
    items: [
      { to: '/app/metas', label: 'Metas financeiras', icon: Target },
      { to: '/app/orcamentos', label: 'Orçamentos', icon: PiggyBank },
      { to: '/app/relatorios', label: 'Relatórios', icon: BarChart3 },
    ],
  },
  {
    title: 'Cadastros',
    items: [
      { to: '/app/contas', label: 'Contas', icon: Wallet },
      { to: '/app/categorias', label: 'Categorias', icon: Tag },
    ],
  },
  {
    title: 'Minha conta',
    items: [
      { to: '/app/perfil', label: 'Perfil', icon: User },
      { to: '/app/configuracoes', label: 'Configurações', icon: Settings },
    ],
  },
]

const ADMIN_NAV = [
  {
    title: 'Administração',
    items: [
      { to: '/app/admin', label: 'Visão geral', icon: ShieldCheck, end: true },
      { to: '/app/admin/usuarios', label: 'Usuários', icon: Users },
      { to: '/app/admin/categorias', label: 'Categorias padrão', icon: Tag },
    ],
  },
]

function NavGroups({ groups, onNavigate }) {
  return (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4" aria-label="Menu principal">
      {groups.map((g, i) => (
        <div key={g.title ?? i}>
          {g.title && <p className="px-3 pb-1.5 text-xs font-semibold text-white/50">{g.title}</p>}
          <ul className="space-y-0.5">
            {g.items.map(({ to, label, icon: Icon, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      isActive ? 'bg-white/14 text-white shadow-[inset_3px_0_0_#60a5fa]' : 'text-white/70 hover:bg-white/8 hover:text-white'
                    }`
                  }
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}

export default function AppLayout() {
  const { user, logout, isAdmin } = useAuth()
  const { theme, toggle } = useTheme()
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const groups = isAdmin ? [...NAV, ...ADMIN_NAV] : NAV

  useEffect(() => { setOpen(false) }, [location.pathname])

  const onLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const sidebar = (onNavigate) => (
    <div className="flex h-full flex-col bg-brand">
      <div className="flex h-16 items-center justify-between px-5">
        <Logo />
        {onNavigate && (
          <button onClick={onNavigate} className="rounded-lg p-1.5 text-white/70 hover:bg-white/10" aria-label="Fechar menu">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>
      <NavGroups groups={groups} onNavigate={onNavigate} />
      <div className="border-t border-white/10 p-3">
        <div className="mb-2 flex items-center gap-3 px-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary font-display text-sm font-bold text-white">
            {user?.name?.trim()?.[0]?.toUpperCase() ?? '?'}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
            <p className="truncate text-xs text-white/55">{user?.email}</p>
          </div>
        </div>
        <button onClick={onLogout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-white/70 hover:bg-white/8 hover:text-white">
          <LogOut className="h-[18px] w-[18px]" aria-hidden /> Sair
        </button>
      </div>
    </div>
  )

  return (
    <RefDataProvider>
      <div className="min-h-dvh lg:pl-64">
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{sidebar(null)}</aside>

        {open && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-[#050b1a]/60" onClick={() => setOpen(false)} aria-hidden />
            <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-2xl">{sidebar(() => setOpen(false))}</aside>
          </div>
        )}

        <header data-app-header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-surface/90 px-4 backdrop-blur sm:px-6 lg:px-8">
          <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-muted hover:bg-surface-2 lg:hidden" aria-label="Abrir menu">
            <Menu className="h-5 w-5" />
          </button>
          <span className="hidden items-center gap-2 text-sm text-muted lg:flex">
            <Banknote className="h-4 w-4" aria-hidden /> Sua vida financeira organizada em um só lugar
          </span>
          <div className="flex items-center gap-1">
            <button onClick={toggle} className="rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-ink" aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}>
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            <NavLink to="/app/relatorios" className="hidden rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-ink sm:block" aria-label="Relatórios">
              <FileText className="h-5 w-5" />
            </NavLink>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </RefDataProvider>
  )
}
