'use client'

import { PermissionGate } from '@/components/common/PermissionGate'
import { useMemo } from 'react'

// Components
import { SalesTable } from './SalesTable'
import { FiltersBar } from './FiltersBar'
import { SummaryCards } from './SummaryCards'
import { BreakEvenCard } from './BreakEvenCard'
import { Topbar } from '@/components/common/Topbar'
import { TopClientsChart } from './TopClientsChart'
import { LossesByReasonCharts } from './LossesByReasonChart'
import { ConversionTables } from './ConversionTables'
import { InactiveClientsTable } from './InactiveClientsTable'
import { FeatureGate } from '@/components/common/FeatureGate'
import { FEATURES } from '@/consts/features'
import { TopProductsChart } from './TopProductsChart'
import { OrdersOriginChart } from './OrdersOriginChart'
import { SalesEvolutionChart } from './SalesEvolutionChart'
import { ApprovedRejectedChart } from './ApprovedRejectedChart'
import { QuotationsOriginChart } from './QuotationsOriginChart'
import { SalesReportPrintButton } from './print/SalesReportPrintButton'
import { AdvancedReportDialog } from './print/AdvancedReportDialog'

// Lib
import {
  calculatePeriodDates,
  formatDateToISO,
  type PeriodType,
} from '@/lib/filter-utils'

// Types
import type { SearchParamsType } from '@/types/coreTypes'

export function SalesReport({ searchParams }: SearchParamsType) {
  // Compute effective search params with default dates when none provided
  const effectiveSearchParams = useMemo(() => {
    if (searchParams?.startDate && searchParams?.endDate) {
      return searchParams
    }

    const period = (searchParams?.period || 'current_month') as PeriodType
    const dates = calculatePeriodDates(period)

    if (!dates) return searchParams

    return {
      ...searchParams,
      startDate: formatDateToISO(dates.startDate),
      endDate: formatDateToISO(dates.endDate),
    }
  }, [searchParams])

  return (
    <div className="space-y-5">
      <Topbar
        title="Relatório de vendas"
        primaryCta={
          <PermissionGate permissions={['reports:sales:edit']}>
            <AdvancedReportDialog />
          </PermissionGate>
        }
        secondaryCta={
          <PermissionGate permissions={['reports:sales:edit']}>
            <SalesReportPrintButton />
          </PermissionGate>
        }
      />
      {/* Filters */}
      <FiltersBar searchParams={searchParams} />

      {/* Summary Cards */}
      <SummaryCards searchParams={effectiveSearchParams} />

      {/* Ponto de equilíbrio da empresa (PRO, com a Base de custos) */}
      <FeatureGate features={[FEATURES.COSTS.COST_BASE]}>
        <BreakEvenCard searchParams={effectiveSearchParams} />
      </FeatureGate>

      {/* Sales Evolution Chart */}
      <SalesEvolutionChart searchParams={effectiveSearchParams} />

      {/* Charts Row: Approved/Rejected, Origin Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <ApprovedRejectedChart searchParams={effectiveSearchParams} />
        <QuotationsOriginChart searchParams={effectiveSearchParams} />
        <OrdersOriginChart searchParams={effectiveSearchParams} />
      </div>

      {/* Rankings Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <TopProductsChart searchParams={effectiveSearchParams} />
        <TopClientsChart searchParams={effectiveSearchParams} />
      </div>

      {/* Perdas por motivo (CRM fase 1). Sem os motivos no plano (START),
          rejeitar e cancelar não pedem motivo e os gráficos ficariam vazios
          (decisão 5 da atualização do Start, 02/12/2026) */}
      <FeatureGate
        features={[
          FEATURES.SALES.QUOTATION_REJECTION_REASONS,
          FEATURES.SALES.SERVICE_ORDER_CANCELLATION_REASON,
        ]}
      >
        <LossesByReasonCharts searchParams={effectiveSearchParams} />
      </FeatureGate>

      {/* Acompanhamento comercial (CRM-6, CRM-4): conversão e recompra */}
      <ConversionTables searchParams={effectiveSearchParams} />
      {/* Clientes sem compra é do acompanhamento comercial (CRM-7) */}
      <FeatureGate features={[FEATURES.SALES.SALES_FOLLOW_UP]}>
        <InactiveClientsTable />
      </FeatureGate>

      {/* Table */}
      <SalesTable searchParams={effectiveSearchParams} />
    </div>
  )
}
