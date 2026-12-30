// As leituras do painel vão pela rota GET /api/leitura no navegador, para
// saírem juntas (B1, 03/12/2026, ver lib/leitura-pela-rota.ts). A gravação da
// meta continua server action.

import { pelaRota } from '@/lib/leitura-pela-rota'
import * as servidor from './dashboard-servidor'

export type {
  DashboardAttention,
  DashboardBucket,
  DashboardDeliveries,
  DashboardFinance,
  DashboardFinanceCards,
  DashboardFinanceWeek,
  DashboardOpenQuotations,
  DashboardSuspicious,
  SuspiciousAlert,
  SuspiciousAnswered,
  SalesGoalData,
  SalesGoalProgress,
  SalesGoalSeller,
  SalesGoalSource,
} from './dashboard-servidor'

export { updateSalesGoals, reviewSuspicious } from './dashboard-servidor'

export const getDashboardFinancialOverview = pelaRota(
  'painel.getDashboardFinancialOverview',
  servidor.getDashboardFinancialOverview,
)
export const getDashboardSalesSummary = pelaRota(
  'painel.getDashboardSalesSummary',
  servidor.getDashboardSalesSummary,
)
export const getDashboardSalesEvolution = pelaRota(
  'painel.getDashboardSalesEvolution',
  servidor.getDashboardSalesEvolution,
)
export const getDashboardTopClients = pelaRota(
  'painel.getDashboardTopClients',
  servidor.getDashboardTopClients,
)
export const getDashboardTopProducts = pelaRota(
  'painel.getDashboardTopProducts',
  servidor.getDashboardTopProducts,
)
export const getDashboardSalesBySeller = pelaRota(
  'painel.getDashboardSalesBySeller',
  servidor.getDashboardSalesBySeller,
)
export const getDashboardSalesGoal = pelaRota(
  'painel.getDashboardSalesGoal',
  servidor.getDashboardSalesGoal,
)
export const getDashboardFinance = pelaRota(
  'painel.getDashboardFinance',
  servidor.getDashboardFinance,
)
export const getDashboardFinanceWeek = pelaRota(
  'painel.getDashboardFinanceWeek',
  servidor.getDashboardFinanceWeek,
)
export const getDashboardDeliveries = pelaRota(
  'painel.getDashboardDeliveries',
  servidor.getDashboardDeliveries,
)
export const getDashboardAttention = pelaRota(
  'painel.getDashboardAttention',
  servidor.getDashboardAttention,
)
export const getDashboardSuspicious = pelaRota(
  'painel.getDashboardSuspicious',
  servidor.getDashboardSuspicious,
)
export const getDashboardOpenQuotations = pelaRota(
  'painel.getDashboardOpenQuotations',
  servidor.getDashboardOpenQuotations,
)
