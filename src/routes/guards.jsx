import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { PageLoader } from '../components/ui'

/** Só entra quem está autenticado (RN005). */
export function ProtectedRoute() {
  const { user, booting } = useAuth()
  const location = useLocation()
  if (booting) return <PageLoader label="Verificando sessão…" />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}

/** Rotas administrativas exigem papel "admin". */
export function AdminRoute() {
  const { isAdmin } = useAuth()
  if (!isAdmin) return <Navigate to="/app" replace />
  return <Outlet />
}

/** Telas de login/cadastro: quem já está logado vai direto ao dashboard. */
export function GuestRoute() {
  const { user, booting } = useAuth()
  if (booting) return <PageLoader label="Verificando sessão…" />
  if (user) return <Navigate to="/app" replace />
  return <Outlet />
}
