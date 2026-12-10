import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { accountsApi, cardsApi, categoriesApi } from '../services/api'
import { useAuth } from './AuthContext'

/**
 * Dados de referência usados por vários formulários/filtros:
 * contas, categorias e cartões. Carregados uma vez por sessão e recarregados
 * sob demanda (`refresh`) após criar/editar.
 */
const RefDataContext = createContext(null)

export function RefDataProvider({ children }) {
  const { user } = useAuth()
  const [accounts, setAccounts] = useState([])
  const [categories, setCategories] = useState([])
  const [cards, setCards] = useState([])
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    const [a, c, k] = await Promise.all([accountsApi.list(), categoriesApi.list(), cardsApi.list()])
    setAccounts(a)
    setCategories(c)
    setCards(k)
  }, [])

  useEffect(() => {
    if (!user) return
    setLoading(true)
    refresh().catch(() => {}).finally(() => setLoading(false))
  }, [user, refresh])

  const value = useMemo(() => {
    // `status` pode não existir na resposta de categorias; ausência = ativa.
    const isActive = (x) => !x.status || x.status === 'active'
    return {
      accounts,
      categories,
      cards,
      loading,
      refresh,
      activeAccounts: accounts.filter(isActive),
      activeCategories: categories.filter(isActive),
      activeCards: cards.filter(isActive),
      categoryById: (id) => categories.find((c) => c.id === id),
    }
  }, [accounts, categories, cards, loading, refresh])

  return <RefDataContext.Provider value={value}>{children}</RefDataContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useRefData() {
  const ctx = useContext(RefDataContext)
  if (!ctx) throw new Error('useRefData deve ser usado dentro de RefDataProvider')
  return ctx
}
