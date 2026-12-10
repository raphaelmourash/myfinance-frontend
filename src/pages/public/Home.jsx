import { Link } from 'react-router-dom'
import { ArrowLeftRight, BarChart3, CreditCard, PiggyBank, Repeat, Target } from 'lucide-react'
import { Button } from '../../components/ui'
import { useAuth } from '../../contexts/AuthContext'

// Valores fictícios, apenas para ilustrar a tela.
const SAMPLE_BARS = [
  { m: 'jul', inc: 62, exp: 48 }, { m: 'ago', inc: 60, exp: 52 }, { m: 'set', inc: 66, exp: 44 },
  { m: 'out', inc: 64, exp: 58 }, { m: 'nov', inc: 70, exp: 50 }, { m: 'dez', inc: 74, exp: 46 },
]

function Preview() {
  return (
    <div className="relative mx-auto w-full max-w-md" aria-hidden>
      <div className="rounded-3xl bg-brand p-6 text-white shadow-2xl shadow-brand/30">
        <p className="text-sm text-white/65">Saldo total das contas</p>
        <p className="num mt-1 font-display text-4xl font-extrabold">R$ 12.480,35</p>
        <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl bg-white/10 p-3">
            <p className="text-white/65">Recebido no mês</p>
            <p className="num mt-0.5 font-bold text-[#4ade80]">R$ 7.400,00</p>
          </div>
          <div className="rounded-xl bg-white/10 p-3">
            <p className="text-white/65">Pago no mês</p>
            <p className="num mt-0.5 font-bold text-[#ff8f8f]">R$ 4.612,90</p>
          </div>
        </div>
        <div className="mt-5 flex h-28 items-stretch gap-2">
          {SAMPLE_BARS.map((b) => (
            <div key={b.m} className="flex flex-1 flex-col items-center gap-1">
              <div className="flex min-h-0 w-full flex-1 items-end gap-0.5">
                <span className="w-1/2 rounded-t bg-[#4ade80]" style={{ height: `${b.inc}%` }} />
                <span className="w-1/2 rounded-t bg-[#ff8f8f]" style={{ height: `${b.exp}%` }} />
              </div>
              <span className="text-[11px] text-white/55">{b.m}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="absolute -bottom-6 -left-3 w-64 rounded-2xl border border-line bg-surface p-4 shadow-xl sm:-left-10">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold">Alimentação</span>
          <span className="num text-warn">82%</span>
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-surface-2"><div className="h-full w-[82%] rounded-full bg-warn" /></div>
        <p className="mt-2 text-xs text-muted">Você já usou 82% do limite do mês.</p>
      </div>
    </div>
  )
}

const FEATURES = [
  { icon: BarChart3, title: 'Dashboard do mês', text: 'Receitas, despesas e resultado em cards e gráficos. Veja para onde o dinheiro está indo.' },
  { icon: Repeat, title: 'Contas que se repetem', text: 'Aluguel, internet e assinaturas viram recorrências, sem esquecer nenhum vencimento.' },
  { icon: CreditCard, title: 'Cartões e parcelas', text: 'Registre compras parceladas e acompanhe a fatura e o limite comprometido.' },
  { icon: ArrowLeftRight, title: 'Transferências sem confusão', text: 'Mover dinheiro entre contas não conta como receita nem como despesa.' },
  { icon: PiggyBank, title: 'Orçamento por categoria', text: 'Defina limites mensais e receba o aviso ao chegar em 80%.' },
  { icon: Target, title: 'Metas com progresso', text: 'Junte para a viagem ou a reserva de emergência e veja o percentual concluído.' },
]

export default function Home() {
  const { user } = useAuth()
  return (
    <main>
      <section className="mx-auto grid max-w-6xl items-center gap-14 px-4 pb-24 pt-14 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:pt-20">
        <div>
          <h1 className="text-[2.6rem] font-extrabold leading-[1.04] sm:text-6xl">Sua vida financeira organizada em um só lugar.</h1>
          <p className="mt-5 max-w-lg text-lg text-muted">
            Tenha controle do seu dinheiro, acompanhe seus gastos e alcance seus objetivos financeiros.
            Contas, cartões, metas e orçamento num painel simples de usar, no computador ou no celular.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to={user ? '/app' : '/cadastro'}><Button size="lg">{user ? 'Abrir meu painel' : 'Criar conta grátis'}</Button></Link>
            {!user && <Link to="/login"><Button size="lg" variant="secondary">Já tenho conta</Button></Link>}
          </div>
        </div>
        <Preview />
      </section>

      <section className="border-y border-line bg-surface py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="max-w-xl text-3xl font-extrabold sm:text-4xl">Tudo o que você precisa para saber quanto sobra no fim do mês</h2>
          <div className="mt-12 grid gap-x-12 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex gap-4">
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary"><Icon className="h-5 w-5" aria-hidden /></span>
                <div>
                  <h3 className="font-display text-lg font-bold">{title}</h3>
                  <p className="mt-1 text-sm text-muted">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-20 text-center sm:px-6">
        <h2 className="text-3xl font-extrabold sm:text-4xl">Comece pela sua primeira conta</h2>
        <p className="mx-auto mt-3 max-w-md text-muted">Cadastre o saldo de hoje e lance as próximas contas a pagar. O resto o MyFinance calcula.</p>
        <Link to={user ? '/app' : '/cadastro'} className="mt-7 inline-block"><Button size="lg">{user ? 'Abrir meu painel' : 'Criar conta grátis'}</Button></Link>
      </section>
    </main>
  )
}
