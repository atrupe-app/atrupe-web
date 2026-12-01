'use client'

import { useQuery } from '@tanstack/react-query'

import { getDashboardTopProducts } from '@/actions/dashboard'
import { getSectorResults } from '@/actions/sector-report'
import { RankingBarChart } from '@/app/(app-sidebar)/relatorios/vendas/components/RankingBarChart'
import { formatCompactBrl } from '@/app/(app-sidebar)/relatorios/vendas/components/ranking-chart-layout'

import { useDashboardValues } from './DashboardValuesContext'

type DashboardFilters = { startDate?: string; endDate?: string }

/** Produtos mais vendidos: o mesmo ranking do relatório de vendas. */
export function DashboardTopProducts({
  filters,
}: {
  filters: DashboardFilters
}) {
  const { showValues, formatValue, maskText } = useDashboardValues()
  const { data = [], isLoading } = useQuery({
    queryKey: ['dashboard-top-products', filters],
    queryFn: () => getDashboardTopProducts(filters),
  })
  return (
    <RankingBarChart
      title="Produtos mais vendidos"
      nameLabel="Produto"
      items={data}
      isLoading={isLoading}
      formatValue={(value) => maskText(formatCompactBrl(value))}
      formatTooltip={formatValue}
      hideActions={!showValues}
      emptyText="Nenhum produto vendido no período."
    />
  )
}

/** Vendas por setor: os números do Resultado por setor, em barras. */
export function DashboardSectorSales({
  filters,
}: {
  filters: DashboardFilters
}) {
  const { showValues, formatValue, maskText } = useDashboardValues()
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-sector-sales', filters],
    queryFn: () => getSectorResults(filters),
  })
  const items = (Array.isArray(data?.sectors) ? data.sectors : [])
    .filter((sector) => sector.value > 0)
    .map((sector) => ({ name: sector.name, value: sector.value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8)
  return (
    <RankingBarChart
      title="Vendas por setor"
      nameLabel="Setor"
      items={items}
      isLoading={isLoading}
      formatValue={(value) => maskText(formatCompactBrl(value))}
      formatTooltip={formatValue}
      hideActions={!showValues}
      emptyText="Nenhuma venda no período."
    />
  )
}
