import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AdminRoute, GuestRoute, ProtectedRoute } from './guards'
import PublicLayout from '../layouts/PublicLayout'
import AppLayout from '../layouts/AppLayout'
import { PageLoader } from '../components/ui'

const Home = lazy(() => import('../pages/public/Home'))
const Login = lazy(() => import('../pages/auth/Login'))
const Register = lazy(() => import('../pages/auth/Register'))
const ForgotPassword = lazy(() => import('../pages/auth/ForgotPassword'))
const Dashboard = lazy(() => import('../pages/dashboard/Dashboard'))
const Accounts = lazy(() => import('../pages/accounts/Accounts'))
const Categories = lazy(() => import('../pages/categories/Categories'))
const Transactions = lazy(() => import('../pages/transactions/Transactions'))
const Transfers = lazy(() => import('../pages/transfers/Transfers'))
const Recurring = lazy(() => import('../pages/recurring/Recurring'))
const CreditCards = lazy(() => import('../pages/credit-cards/CreditCards'))
const Purchases = lazy(() => import('../pages/credit-cards/Purchases'))
const Invoices = lazy(() => import('../pages/credit-cards/Invoices'))
const Goals = lazy(() => import('../pages/goals/Goals'))
const Budgets = lazy(() => import('../pages/budgets/Budgets'))
const Reports = lazy(() => import('../pages/reports/Reports'))
const Profile = lazy(() => import('../pages/profile/Profile'))
const Settings = lazy(() => import('../pages/profile/Settings'))
const AdminOverview = lazy(() => import('../pages/admin/AdminOverview'))
const AdminUsers = lazy(() => import('../pages/admin/AdminUsers'))
const AdminCategories = lazy(() => import('../pages/admin/AdminCategories'))

export default function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route element={<GuestRoute />}>
            <Route path="/login" element={<Login />} />
            <Route path="/cadastro" element={<Register />} />
          </Route>
          <Route path="/recuperar-senha" element={<ForgotPassword />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route path="/app" element={<AppLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="contas" element={<Accounts />} />
            <Route path="categorias" element={<Categories />} />
            <Route path="receitas" element={<Transactions kind="income" />} />
            <Route path="despesas" element={<Transactions kind="expense" />} />
            <Route path="transferencias" element={<Transfers />} />
            <Route path="recorrentes" element={<Recurring />} />
            <Route path="cartoes" element={<CreditCards />} />
            <Route path="compras" element={<Purchases />} />
            <Route path="faturas" element={<Invoices />} />
            <Route path="metas" element={<Goals />} />
            <Route path="orcamentos" element={<Budgets />} />
            <Route path="relatorios" element={<Reports />} />
            <Route path="perfil" element={<Profile />} />
            <Route path="configuracoes" element={<Settings />} />
            <Route element={<AdminRoute />}>
              <Route path="admin" element={<AdminOverview />} />
              <Route path="admin/usuarios" element={<AdminUsers />} />
              <Route path="admin/categorias" element={<AdminCategories />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
