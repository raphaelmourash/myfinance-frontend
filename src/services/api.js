import axios from 'axios'

const TOKEN_KEY = 'myfinance:token'

export const tokenStore = {
  get: () => {
    try { return localStorage.getItem(TOKEN_KEY) } catch { return null }
  },
  set: (t) => {
    try { localStorage.setItem(TOKEN_KEY, t) } catch { /* armazenamento indisponível */ }
  },
  clear: () => {
    try { localStorage.removeItem(TOKEN_KEY) } catch { /* armazenamento indisponível */ }
  },
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 20000,
})

api.interceptors.request.use((config) => {
  const token = tokenStore.get()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Token inválido/expirado em qualquer rota privada => encerra a sessão (RN005).
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const url = error.config?.url ?? ''
    const isAuthAttempt = /\/auth\/(login|register|forgot-password|reset-password)/.test(url)
    if (error.response?.status === 401 && !isAuthAttempt && tokenStore.get()) {
      tokenStore.clear()
      window.dispatchEvent(new Event('myfinance:unauthorized'))
    }
    return Promise.reject(error)
  },
)

/** Extrai uma mensagem legível de um erro do axios. */
export function errorMessage(err, fallback = 'Não foi possível concluir a operação.') {
  if (err?.response?.data?.error) return err.response.data.error
  if (err?.code === 'ERR_NETWORK') return 'Sem conexão com o servidor. Verifique se o backend está em execução.'
  if (err?.code === 'ECONNABORTED') return 'O servidor demorou demais para responder.'
  return err?.message || fallback
}

/** Extrai detalhes estruturados (ex.: payload do erro 409) quando disponíveis. */
export function errorDetails(err) {
  return err?.response?.data?.details ?? null
}

const data = (p) => p.then((r) => r.data)

export const authApi = {
  register: (body) => data(api.post('/auth/register', body)),
  login: (body) => data(api.post('/auth/login', body)),
  me: () => data(api.get('/auth/me')),
  updateMe: (body) => data(api.patch('/auth/me', body)),
  changePassword: (body) => data(api.patch('/auth/password', body)),
  forgotPassword: (body) => data(api.post('/auth/forgot-password', body)),
  resetPassword: (body) => data(api.post('/auth/reset-password', body)),
  deleteAccount: (body) => data(api.delete('/auth/account', { data: body })),
}

export const accountsApi = {
  list: () => data(api.get('/accounts')),
  dependencies: (id) => data(api.get(`/accounts/${id}/dependencies`)),
  create: (body) => data(api.post('/accounts', body)),
  update: (id, body) => data(api.put(`/accounts/${id}`, body)),
  remove: (id) => data(api.delete(`/accounts/${id}`)),
}

export const categoriesApi = {
  list: () => data(api.get('/categories')),
  create: (body) => data(api.post('/categories', body)),
  update: (id, body) => data(api.put(`/categories/${id}`, body)),
  remove: (id) => data(api.delete(`/categories/${id}`)),
}

export const transactionsApi = {
  list: (params) => data(api.get('/transactions', { params })),
  create: (body) => data(api.post('/transactions', body)),
  update: (id, body) => data(api.patch(`/transactions/${id}`, body)),
  pay: (id) => data(api.patch(`/transactions/${id}/pay`)),
  cancel: (id) => data(api.patch(`/transactions/${id}/cancel`)),
  remove: (id) => data(api.delete(`/transactions/${id}`)),
}

export const dashboardApi = {
  summary: (params) => data(api.get('/dashboard/summary', { params })),
}

export const cardsApi = {
  list: () => data(api.get('/credit-cards')),
  create: (body) => data(api.post('/credit-cards', body)),
  update: (id, body) => data(api.put(`/credit-cards/${id}`, body)),
  invoices: (id, params) => data(api.get(`/credit-cards/${id}/invoices`, { params })),
  payInvoice: (id, body) => data(api.post(`/credit-cards/${id}/invoices/pay`, body)),
}

export const goalsApi = {
  list: () => data(api.get('/goals')),
  create: (body) => data(api.post('/goals', body)),
  update: (id, body) => data(api.patch(`/goals/${id}`, body)),
  remove: (id) => data(api.delete(`/goals/${id}`)),
  addEntry: (id, body) => data(api.post(`/goals/${id}/entries`, body)),
}

export const budgetsApi = {
  list: (params) => data(api.get('/budgets', { params })),
  upsert: (body) => data(api.post('/budgets', body)),
  update: (id, body) => data(api.patch(`/budgets/${id}`, body)),
  remove: (id) => data(api.delete(`/budgets/${id}`)),
}

export const recurringApi = {
  list: () => data(api.get('/recurring-rules')),
  create: (body) => data(api.post('/recurring-rules', body)),
  update: (id, body) => data(api.patch(`/recurring-rules/${id}`, body)),
  pause: (id) => data(api.patch(`/recurring-rules/${id}/pause`)),
  resume: (id) => data(api.patch(`/recurring-rules/${id}/resume`)),
  remove: (id) => data(api.delete(`/recurring-rules/${id}`)),
  generate: (id, body = {}) => data(api.post(`/recurring-rules/${id}/generate`, body)),
}

export const reportsApi = {
  income: (params) => data(api.get('/reports/income', { params })),
  expenses: (params) => data(api.get('/reports/expenses', { params })),
  cashFlow: (params) => data(api.get('/reports/cash-flow', { params })),
  exportCsv: (params) => api.get('/reports/export/csv', { params, responseType: 'blob' }).then((r) => r.data),
}

export const adminApi = {
  users: () => data(api.get('/admin/users')),
  setUserStatus: (id, status) => data(api.patch(`/admin/users/${id}/status`, { status })),
  stats: () => data(api.get('/admin/stats')),
  createDefaultCategory: (body) => data(api.post('/admin/categories/default', body)),
}