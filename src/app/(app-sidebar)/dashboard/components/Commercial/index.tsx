'use client'

import { useQuery } from '@tanstack/react-query'

import { getDashboardSalesSummary } from '@/actions/dashboard'
import { usePermissions } from '@/hooks/usePermissions'

import { useDashboardValues } from '../DashboardValuesContext'
import { StatCard } from '../StatCard'

export { SalesGoalCard, SellersGoalCard } from './SalesGoalPanel'
export { OpenQuotations } from './OpenQuotations'

type DashboardFilters = { startDate?: string; endDate?: string }

/**
 * Os cartões do comercial (Maicol, 01/12/2026): o que foi vendido, o que
 * está aguardando resposta e o que não foi aprovado. O vendedor vê os
 * números dele; quem tem "Vendas de outros Vendedores" vê os da equipe (a
 * API fixa o vendedor de quem não tem).
 */
export function CommercialCards({ filters }: { filters: DashboardFilters }) {
  const { formatValue } = useDashboardValues()
  const { hasPermission } = usePermissions()

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-sales-summary', filters],
    queryFn: () => getDashboardSalesSummary(filters),
  })

  const quotations = hasPermission('sale:quotation:view')
    ? '/vendas/orcamentos'
    : undefined
  const lostCount =
    (data?.rejectedCount ?? 0) +
    (data?.expiredCount ?? 0) +
    (data?.canceledCount ?? 0)
  const lostTotal =
    (data?.rejectedTotal ?? 0) +
    (data?.expiredTotal ?? 0) +
    (data?.canceledTotal ?? 0)

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        title="Vendas aprovadas"
        tone="success"
        isLoading={isLoading}
        value={formatValue(data?.approvedTotal || 0)}
        detail={`${data?.approvedCount || 0} aprovadas no período`}
        segments={[{ label: 'Aprovadas', amount: data?.approvedCount || 0 }]}
        links={[
          { label: `Ticket médio ${formatValue(data?.averageTicket || 0)}` },
        ]}
      />
      <StatCard
        title="Aguardando resposta"
        tone="warning"
        isLoading={isLoading}
        value={formatValue(data?.noResponseTotal || 0)}
        detail="oportunidades em aberto"
        segments={[{ label: 'Aguardando', amount: data?.noResponseCount || 0 }]}
        links={[
          {
            label: `${data?.noResponseCount || 0} orçamentos`,
            href: quotations,
          },
        ]}
      />
      <StatCard
        title="Não aprovadas"
        tone="danger"
        isLoading={isLoading}
        value={formatValue(lostTotal)}
        detail="rejeitadas, vencidas e canceladas"
        segments={[
          { label: 'Rejeitadas', amount: data?.rejectedCount || 0 },
          { label: 'Vencidas', amount: data?.expiredCount || 0 },
          { label: 'Canceladas', amount: data?.canceledCount || 0 },
        ]}
        links={[{ label: `${lostCount} orçamentos`, href: quotations }]}
      />
      <StatCard
        title="Comissão estimada"
        tone="info"
        isLoading={isLoading}
        value={formatValue(data?.commission || 0)}
        detail="sobre vendas aprovadas"
        segments={[{ label: 'Comissão', amount: data?.commission || 0 }]}
        links={[{ label: `Aprovação média ${data?.approvalTime || '0d 0h'}` }]}
      />
    </div>
  )
}
