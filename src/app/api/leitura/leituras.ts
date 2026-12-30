import * as cruds from '@/actions/_cruds-servidor'
import * as painel from '@/actions/dashboard-servidor'
import * as vendas from '@/actions/sales-report-servidor'

/**
 * As leituras que a rota /api/leitura pode chamar, pela chave usada em
 * `pelaRota` (lib/leitura-pela-rota.ts). Só leitura: gravação continua server
 * action.
 */
export const LEITURAS: Record<string, (...args: never[]) => Promise<unknown>> =
  {
    'cruds.getData': cruds.getData,
    'cruds.getDataOld': cruds.getDataOld,
    'cruds.getItem': cruds.getItem,
    'cruds.getItemOld': cruds.getItemOld,

    'painel.getDashboardFinancialOverview':
      painel.getDashboardFinancialOverview,
    'painel.getDashboardSalesSummary': painel.getDashboardSalesSummary,
    'painel.getDashboardSalesEvolution': painel.getDashboardSalesEvolution,
    'painel.getDashboardTopClients': painel.getDashboardTopClients,
    'painel.getDashboardTopProducts': painel.getDashboardTopProducts,
    'painel.getDashboardSalesBySeller': painel.getDashboardSalesBySeller,
    'painel.getDashboardSalesGoal': painel.getDashboardSalesGoal,
    'painel.getDashboardFinance': painel.getDashboardFinance,
    'painel.getDashboardFinanceWeek': painel.getDashboardFinanceWeek,
    'painel.getDashboardDeliveries': painel.getDashboardDeliveries,
    'painel.getDashboardAttention': painel.getDashboardAttention,
    'painel.getDashboardSuspicious': painel.getDashboardSuspicious,
    'painel.getDashboardOpenQuotations': painel.getDashboardOpenQuotations,

    'vendas.getSalesReportSummary': vendas.getSalesReportSummary,
    'vendas.getSalesBreakEven': vendas.getSalesBreakEven,
    'vendas.getSalesEvolution': vendas.getSalesEvolution,
    'vendas.getApprovedRejected': vendas.getApprovedRejected,
    'vendas.getQuotationsOrigin': vendas.getQuotationsOrigin,
    'vendas.getLossesByReason': vendas.getLossesByReason,
    'vendas.getConversion': vendas.getConversion,
    'vendas.getInactiveClients': vendas.getInactiveClients,
    'vendas.getOrdersOrigin': vendas.getOrdersOrigin,
    'vendas.getTopProducts': vendas.getTopProducts,
    'vendas.getTopClients': vendas.getTopClients,
    'vendas.getSalesTableData': vendas.getSalesTableData,
    'vendas.getSalesPermissions': vendas.getSalesPermissions,
    'vendas.getSellers': vendas.getSellers,
  }
