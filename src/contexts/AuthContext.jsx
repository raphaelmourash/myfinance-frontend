import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { authApi, tokenStore } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [booting, setBooting] = useState(() => Boolean(tokenStore.get()))

  // Ao abrir o app, valida o token salvo consultando /auth/me.
  useEffect(() => {
    if (!tokenStore.get()) return undefined
    let alive = true
    authApi.me()
      .then((u) => alive && setUser(u))
      .catch(() => tokenStore.clear())
      .finally(() => alive && setBooting(false))
    return () => { alive = false }
  }, [])

  // Interceptor sinaliza 401 em rota privada.
  useEffect(() => {
    const onUnauthorized = () => setUser(null)
    window.addEventListener('myfinance:unauthorized', onUnauthorized)
    return () => window.removeEventListener('myfinance:unauthorized', onUnauthorized)
  }, [])

  const login = useCallback(async (email, password) => {
    const { token, user: u } = await authApi.login({ email, password })
    tokenStore.set(token)
    setUser(u)
    return u
  }, [])

  const register = useCallback(async (payload) => {
    const { token, user: u } = await authApi.register(payload)
    tokenStore.set(token)
    setUser(u)
    return u
  }, [])

  const logout = useCallback(() => {
    tokenStore.clear()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, setUser, booting, login, register, logout, isAdmin: user?.role === 'admin' }),
    [user, booting, login, register, logout],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider')
  return ctx
}
