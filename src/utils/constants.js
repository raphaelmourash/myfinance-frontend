export const ACCOUNT_TYPES = [
  { value: 'checking', label: 'Conta corrente' },
  { value: 'savings', label: 'Poupança' },
  { value: 'wallet', label: 'Carteira / dinheiro' },
  { value: 'investment', label: 'Investimentos' },
  { value: 'other', label: 'Outra' },
]
export const accountTypeLabel = (v) => ACCOUNT_TYPES.find((t) => t.value === v)?.label ?? v

export const TX_STATUS = {
  pending: { label: 'Pendente', tone: 'warn' },
  paid: { label: 'Efetivado', tone: 'income' },
  overdue: { label: 'Vencido', tone: 'expense' },
  cancelled: { label: 'Cancelado', tone: 'neutral' },
}
export const txStatusLabel = (status, type) => {
  if (status === 'paid') return type === 'income' ? 'Recebida' : type === 'transfer' ? 'Realizada' : 'Paga'
  return TX_STATUS[status]?.label ?? status
}

export const FREQUENCIES = [
  { value: 'weekly', label: 'Semanal' },
  { value: 'monthly', label: 'Mensal' },
  { value: 'yearly', label: 'Anual' },
]
export const frequencyLabel = (v) => FREQUENCIES.find((f) => f.value === v)?.label ?? v

export const USER_STATUS = {
  active: { label: 'Ativo', tone: 'income' },
  inactive: { label: 'Inativo', tone: 'neutral' },
  blocked: { label: 'Bloqueado', tone: 'expense' },
}

// Paleta categórica validada (ordem fixa) para gráficos de categorias.
export const CATEGORICAL = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647']

export const CATEGORY_COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#06b6d4', '#2563eb', '#8b5cf6', '#ec4899', '#64748b']

export const PAGE_SIZE = 10
