import { Link } from 'react-router-dom'
import Logo from '../components/Logo'

/** Moldura das telas de login/cadastro/recuperação: painel de marca + formulário. */
export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-[calc(100dvh-4rem)] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative hidden overflow-hidden bg-brand p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <Logo />
        <div className="relative z-10 max-w-md">
          <p className="font-display text-4xl font-extrabold leading-[1.1]">Tenha controle do seu dinheiro, acompanhe seus gastos e alcance seus objetivos.</p>
          <ul className="mt-8 space-y-3 text-white/75">
            <li>Saldo de todas as contas em um só lugar</li>
            <li>Contas a pagar com aviso de vencimento</li>
            <li>Metas e orçamentos que se atualizam sozinhos</li>
          </ul>
        </div>
        <svg className="absolute -bottom-10 -right-10 h-72 w-72 text-white/[0.06]" viewBox="0 0 100 100" aria-hidden>
          <circle cx="50" cy="50" r="48" fill="none" stroke="currentColor" strokeWidth="6" />
          <circle cx="50" cy="50" r="30" fill="none" stroke="currentColor" strokeWidth="6" />
          <circle cx="50" cy="50" r="12" fill="currentColor" />
        </svg>
        <p className="relative z-10 text-sm text-white/50">Seus dados financeiros ficam isolados: só você acessa seus lançamentos.</p>
      </aside>
      <section className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-8 block lg:hidden"><Logo tone="dark" /></Link>
          <h1 className="text-3xl font-extrabold">{title}</h1>
          {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
          <div className="mt-7">{children}</div>
          {footer && <div className="mt-6 text-center text-sm text-muted">{footer}</div>}
        </div>
      </section>
    </div>
  )
}
