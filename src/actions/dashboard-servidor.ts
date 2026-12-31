'use server'

import apiInstance from '@/lib/api'
import type {
  SalesEvolutionResponse,
  SalesSummary,
  TopClientData,
  TopProductData,
} from '@/app/(app-sidebar)/relatorios/vendas/types'

type DashboardFilters = {
  startDate?: string
  endDate?: string
}

type FlowSideTotals = {
  expected: number
  totalPaid: number
  // Campos opcionais: versões anteriores da API não os devolviam.
  open?: number
  paidCount?: number
  overdue?: number
  overdueCount?: number
}

type FlowTotals = {
  receivables: FlowSideTotals
  payables: FlowSideTotals
}

type SalesSellerRanking = {
  name: string
  value: number
  count: number
}

const emptySalesSummary: SalesSummary = {
  approvedTotal: 0,
  approvedCount: 0,
  rejectedTotal: 0,
  rejectedCount: 0,
  noResponseTotal: 0,
  noResponseCount: 0,
  expiredTotal: 0,
  expiredCount: 0,
  canceledTotal: 0,
  canceledCount: 0,
  averageTicket: 0,
  commission: 0,
  approvalTime: '0d 0h',
}

const emptyFlowSideTotals: FlowSideTotals = {
  expected: 0,
  totalPaid: 0,
  open: 0,
  paidCount: 0,
  overdue: 0,
  overdueCount: 0,
}

const emptyFlowTotals: FlowTotals = {
  receivables: emptyFlowSideTotals,
  payables: emptyFlowSideTotals,
}

function cleanFilters(filters?: DashboardFilters) {
  return Object.fromEntries(
    Object.entries(filters || {}).filter(([, value]) => Boolean(value)),
  )
}

// O resumo financeiro do dashboard sai inteiro de /financial/flow/totals, para
// valor e legenda de cada card falarem do mesmo conjunto de parcelas. São duas
// janelas do mesmo período: o realizado vai pela data de pagamento, e o a
// realizar e os vencidos pelo vencimento. Com tudo pelo vencimento, a parcela
// que vence em novembro e foi recebida em outubro entrava como receita
// realizada de novembro.
export async function getDashboardFinancialOverview(
  filters?: DashboardFilters,
): Promise<{ byPaidDate: FlowTotals; byDueDate: FlowTotals }> {
  const api = await apiInstance()
  const params = cleanFilters(filters)

  try {
    const [byPaidDate, byDueDate] = await Promise.all([
      api.get('/financial/flow/totals', {
        params: { ...params, dateType: 'paidDate' },
      }),
      api.get('/financial/flow/totals', {
        params: { ...params, dateType: 'dueDate' },
      }),
    ])

    return {
      byPaidDate: byPaidDate.data || emptyFlowTotals,
      byDueDate: byDueDate.data || emptyFlowTotals,
    }
  } catch (error) {
    console.error('Error fetching dashboard financial overview:', error)
    return { byPaidDate: emptyFlowTotals, byDueDate: emptyFlowTotals }
  }
}

export async function getDashboardSalesSummary(
  filters?: DashboardFilters,
): Promise<SalesSummary> {
  const api = await apiInstance()

  try {
    const res = await api.get('/report/sales/summary', {
      params: cleanFilters(filters),
    })
    return res.data || emptySalesSummary
  } catch (error) {
    console.error('Error fetching dashboard sales summary:', error)
    return emptySalesSummary
  }
}

export async function getDashboardSalesEvolution(
  filters?: DashboardFilters,
): Promise<SalesEvolutionResponse> {
  const api = await apiInstance()

  try {
    const res = await api.get('/report/sales/evolution', {
      params: cleanFilters(filters),
    })
    return res.data
  } catch (error) {
    console.error('Error fetching dashboard sales evolution:', error)
    return { mode: 'daily', data: [], yearlyData: [] }
  }
}

export async function getDashboardTopClients(
  filters?: DashboardFilters,
): Promise<TopClientData[]> {
  const api = await apiInstance()

  try {
    const res = await api.get('/report/sales/top-clients', {
      params: cleanFilters(filters),
    })
    // Só lista: um corpo de outro formato (erro, API de mentira da
    // fronteira) derrubava o gráfico de ranking no navegador
    return Array.isArray(res.data) ? res.data : []
  } catch (error) {
    console.error('Error fetching dashboard top clients:', error)
    return []
  }
}

export async function getDashboardTopProducts(
  filters?: DashboardFilters,
): Promise<TopProductData[]> {
  const api = await apiInstance()

  try {
    const res = await api.get('/report/sales/top-products', {
      params: cleanFilters(filters),
    })
    // Só lista: um corpo de outro formato (erro, API de mentira da
    // fronteira) derrubava o gráfico de ranking no navegador
    return Array.isArray(res.data) ? res.data : []
  } catch (error) {
    console.error('Error fetching dashboard top products:', error)
    return []
  }
}

export async function getDashboardSalesBySeller(
  filters?: DashboardFilters,
): Promise<SalesSellerRanking[]> {
  const api = await apiInstance()

  try {
    const res = await api.get('/report/sales/by-seller', {
      params: cleanFilters(filters),
    })

    // Só lista: um corpo de outro formato (erro, API de mentira da
    // fronteira) derrubava o gráfico de ranking no navegador
    return Array.isArray(res.data) ? res.data : []
  } catch (error) {
    console.error('Error fetching dashboard sales by seller:', error)
    return []
  }
}

// A meta de vendas do mês (Maicol, 01/12/2026): a de cada vendedor e a da
// empresa, que é a soma. Quem não vê as vendas dos outros recebe só a dele
export type SalesGoalSource = 'DEFINED' | 'LAST_RESULT' | 'BEST_MONTH' | 'NONE'

export type SalesGoalProgress = {
  source: SalesGoalSource
  goal: number | null
  // O mês (AAAA-MM) de onde a base saiu, quando ninguém definiu a meta
  baseMonth: string | null
  sold: number
  dailyGoal: number | null
  expected: number | null
  // O vendido menos o esperado até hoje: positivo é acima da meta
  ahead: number | null
  missing: number | null
  neededPerDay: number | null
  reachedPercent: number | null
}

export type SalesGoalSeller = SalesGoalProgress & {
  employeeId: string
  name: string
  definedGoal: number | null
}

export type SalesGoalData = {
  month: string
  today: string
  businessDays: { total: number; elapsed: number; remaining: number }
  // Em cada dia do mês: a fração da meta que já devia estar vendida e o
  // vendido acumulado (nulo nos dias que ainda não chegaram)
  pace?: { date: string; share: number; sold: number | null }[]
  scope: 'SELLER' | 'COMPANY'
  company: SalesGoalProgress & {
    sellersByResult: number
    sellersWithoutGoal: number
  }
  sellers: SalesGoalSeller[]
  canEdit: boolean
}

// Nulo quando a API ainda não tem a rota ou a pessoa não vê valores: o
// painel segue sem o bloco da meta
export async function getDashboardSalesGoal(): Promise<SalesGoalData | null> {
  const api = await apiInstance()

  try {
    const res = await api.get('/report/sales/goal')
    return res.data && Array.isArray(res.data.sellers) ? res.data : null
  } catch (error) {
    console.error('Error fetching dashboard sales goal:', error)
    return null
  }
}

export async function updateSalesGoals(
  goals: { employeeId: string; value: number | null }[],
): Promise<{ ok: boolean; message?: string }> {
  const api = await apiInstance()

  try {
    await api.put('/report/sales/goal', { goals })
    return { ok: true }
  } catch (error) {
    const message = (
      error as { response?: { data?: { message?: string | string[] } } }
    )?.response?.data?.message
    return {
      ok: false,
      message: Array.isArray(message)
        ? message.join(', ')
        : message || 'Não foi possível salvar as metas',
    }
  }
}

// ── Os blocos do painel inicial (Maicol, 01/12/2026) ────────────────────────
// Todos devolvem nulo quando a API ainda não tem a rota ou a pessoa não tem
// a permissão: o painel segue sem o bloco.

export type DashboardBucket = {
  amount: number
  count: number
  parties: number
  segments: { label: string; amount: number }[]
  oldestDays: number | null
}

export type DashboardFinanceCards = {
  paid: DashboardBucket
  dueToday: DashboardBucket
  open: DashboardBucket
  overdue: DashboardBucket
}

export type DashboardFinance = {
  today: string
  period: { start: string; end: string }
  receivables: DashboardFinanceCards
  payables: DashboardFinanceCards
  debtors: { name: string; amount: number; count: number; oldestDays: number }[]
  expensesByNature: { name: string; amount: number }[]
}

type AgendaDay = { date: string; count: number; amount: number }
type AgendaRow = {
  description: string | null
  party: string | null
  dueDate: string
  overdueDays: number
  amount: number
}

export type DashboardFinanceWeek = {
  today: string
  days: string[]
  payables: {
    cards: DashboardFinanceCards
    agenda: AgendaDay[]
    today: { rows: AgendaRow[]; total: number }
  }
  receivables: {
    cards: DashboardFinanceCards
    agenda: AgendaDay[]
    overdue: { rows: AgendaRow[]; total: number }
  }
}

export type DashboardDeliveries = {
  today: string
  todayCount: number
  weekCount: number
  lateCount: number
  oldestLateDays: number | null
  deliveredMonth: number
  deliveredPreviousMonth: number
  days: { date: string; count: number }[]
  attention: {
    id: string
    orderId: string | null
    date: string
    code: string
    description: string | null
    client: string | null
    lateDays: number
  }[]
}

export type DashboardAttention = {
  today: string
  items: {
    key: string
    count: number
    detail: string | null
    severity: 'high' | 'medium' | 'low'
  }[]
}

export type DashboardOpenQuotations = {
  today: string
  total: number
  rows: {
    id: string
    client: string | null
    dueDate: string | null
    daysLeft: number | null
    value?: number | null
  }[]
}

type ResponseBody = Record<string, unknown>

const isObject = (value: unknown): value is ResponseBody =>
  !!value && typeof value === 'object' && !Array.isArray(value)

// Só a resposta no formato da rota vale: outra coisa (uma API que responde
// 200 sem ter a rota, a API de mentira da fronteira) tira o bloco do painel,
// em vez de derrubar a página ao ler um campo que não veio
async function dashboardGet<T>(
  path: string,
  hasShape: (body: ResponseBody) => boolean,
  params?: Record<string, unknown>,
): Promise<T | null> {
  const api = await apiInstance()
  try {
    const res = await api.get(`/dashboard/${path}`, { params })
    return isObject(res.data) && hasShape(res.data) ? (res.data as T) : null
  } catch (error) {
    console.error(`Error fetching dashboard ${path}:`, error)
    return null
  }
}

export async function getDashboardFinance(filters?: DashboardFilters) {
  return dashboardGet<DashboardFinance>(
    'finance',
    (body) =>
      isObject(body.receivables) &&
      isObject(body.payables) &&
      Array.isArray(body.debtors) &&
      Array.isArray(body.expensesByNature),
    cleanFilters(filters),
  )
}

export async function getDashboardFinanceWeek() {
  return dashboardGet<DashboardFinanceWeek>(
    'finance-week',
    (body) =>
      Array.isArray(body.days) &&
      isObject(body.payables) &&
      isObject(body.receivables),
  )
}

export async function getDashboardDeliveries() {
  return dashboardGet<DashboardDeliveries>(
    'deliveries',
    (body) => Array.isArray(body.days) && Array.isArray(body.attention),
  )
}

export async function getDashboardAttention() {
  return dashboardGet<DashboardAttention>('attention', (body) =>
    Array.isArray(body.items),
  )
}

export async function getDashboardOpenQuotations() {
  return dashboardGet<DashboardOpenQuotations>(
    'open-quotations',
    (body) => Array.isArray(body.rows) && typeof body.total === 'number',
  )
}

// ── As ações a conferir do administrador (Maicol, 24/12/2026) ───────────────

export type SuspiciousKind =
  | 'old_date'
  | 'far_date'
  | 'payment_date'
  | 'new_supplier_paid'
  | 'same_day_cash'
  | 'undo_payment'
  | 'canceled_after_paid'
  // O estorno de uma transferência entre contas (30/12/2026)
  | 'transfer_reversed'

export type SuspiciousAlert = {
  key: string
  kind: SuspiciousKind
  // 'transfer': o aviso não é de um título
  side: 'payable' | 'receivable' | 'transfer'
  at: string
  userId: string
  userName: string | null
  titleId: string
  description: string | null
  partyName: string | null
  // Em centavos
  amount: number
  date: string | null
}

export type SuspiciousAnswered = SuspiciousAlert & {
  verdict: 'NORMAL' | 'NOT_NORMAL'
  reviewedByName: string | null
  reviewedAt: string
}

export type DashboardSuspicious = {
  openCount: number
  open: SuspiciousAlert[]
  answered: SuspiciousAnswered[]
}

export async function getDashboardSuspicious() {
  return dashboardGet<DashboardSuspicious>(
    'suspicious',
    (body) => Array.isArray(body.open) && Array.isArray(body.answered),
  )
}

export async function reviewSuspicious(
  key: string,
  verdict: 'NORMAL' | 'NOT_NORMAL',
): Promise<{ ok: boolean; message?: string }> {
  const api = await apiInstance()
  try {
    await api.post('/dashboard/suspicious/review', { key, verdict })
    return { ok: true }
  } catch (error) {
    const message = (
      error as { response?: { data?: { message?: string | string[] } } }
    )?.response?.data?.message
    return {
      ok: false,
      message: Array.isArray(message)
        ? message.join(', ')
        : message || 'Não foi possível gravar a resposta',
    }
  }
}
