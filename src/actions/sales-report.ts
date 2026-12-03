// As leituras do Relatório de vendas vão pela rota GET /api/leitura no
// navegador, para saírem juntas (B1, 03/12/2026, ver lib/leitura-pela-rota.ts).

import { pelaRota } from '@/lib/leitura-pela-rota'
import * as servidor from './sales-report-servidor'

export const getSalesReportSummary = pelaRota(
  'vendas.getSalesReportSummary',
  servidor.getSalesReportSummary,
)

export const getSalesBreakEven = pelaRota(
  'vendas.getSalesBreakEven',
  servidor.getSalesBreakEven,
)

export const getSalesEvolution = pelaRota(
  'vendas.getSalesEvolution',
  servidor.getSalesEvolution,
)

export const getApprovedRejected = pelaRota(
  'vendas.getApprovedRejected',
  servidor.getApprovedRejected,
)

export const getQuotationsOrigin = pelaRota(
  'vendas.getQuotationsOrigin',
  servidor.getQuotationsOrigin,
)

export const getLossesByReason = pelaRota(
  'vendas.getLossesByReason',
  servidor.getLossesByReason,
)

export const getConversion = pelaRota(
  'vendas.getConversion',
  servidor.getConversion,
)

export const getInactiveClients = pelaRota(
  'vendas.getInactiveClients',
  servidor.getInactiveClients,
)

export const getOrdersOrigin = pelaRota(
  'vendas.getOrdersOrigin',
  servidor.getOrdersOrigin,
)

export const getTopProducts = pelaRota(
  'vendas.getTopProducts',
  servidor.getTopProducts,
)

export const getTopClients = pelaRota(
  'vendas.getTopClients',
  servidor.getTopClients,
)

export const getSalesTableData = pelaRota(
  'vendas.getSalesTableData',
  servidor.getSalesTableData,
)

export const getSalesPermissions = pelaRota(
  'vendas.getSalesPermissions',
  servidor.getSalesPermissions,
)

export const getSellers = pelaRota('vendas.getSellers', servidor.getSellers)
