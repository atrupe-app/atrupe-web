'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Icon } from '@/components/ui/icon'
import { PermissionGate } from '@/components/common/PermissionGate'

import { getDashboardSalesSummary } from '@/actions/dashboard'

import { formatPercent } from '@/i18n/format'
import { DEFAULT_LOCALE } from '@/i18n/config'

import {
  IconCircleCheck,
  IconClockHour4,
  IconCoin,
  IconPercentage,
  IconReceiptDollar,
  IconUrgent,
} from '@tabler/icons-react'

import { useDashboardValues } from '../DashboardValuesContext'
import { SalesGoalPanel } from './SalesGoalPanel'

type DashboardFilters = {
  startDate?: string
  endDate?: string
}

/**
 * O comercial do painel (Maicol, 01/12/2026): junta o "Resumo de vendas" e
 * os "Orçamentos" num bloco só, com a meta do mês em cima. O vendedor vê os
 * números dele; quem tem "Vendas de outros Vendedores" vê os da equipe (a
 * API fixa o vendedor de quem não tem).
 */
export function CommercialOverview({ filters }: { filters: DashboardFilters }) {
  const { formatValue, canSeeValues } = useDashboardValues()

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-sales-summary', filters],
    queryFn: () => getDashboardSalesSummary(filters),
  })

  const approved = data?.approvedCount ?? 0
  const lost =
    (data?.rejectedCount ?? 0) +
    (data?.expiredCount ?? 0) +
    (data?.canceledCount ?? 0)
  const decided = approved + lost

  const cards = [
    {
      label: 'Vendas aprovadas',
      value: formatValue(data?.approvedTotal || 0),
      detail: `${approved} aprovadas`,
      icon: IconCircleCheck,
    },
    {
      label: 'Oportunidades em aberto',
      value: formatValue(data?.noResponseTotal || 0),
      detail: `${data?.noResponseCount || 0} orçamentos aguardando`,
      icon: IconClockHour4,
    },
    {
      label: 'Conversão',
      value: decided
        ? formatPercent(approved / decided, DEFAULT_LOCALE, 1)
        : '-',
      detail: `${approved} de ${decided} com resposta`,
      icon: IconPercentage,
    },
    {
      label: 'Ticket médio',
      value: formatValue(data?.averageTicket || 0),
      detail: `Aprovação média ${data?.approvalTime || '0d 0h'}`,
      icon: IconCoin,
    },
    {
      label: 'Comissão estimada',
      value: formatValue(data?.commission || 0),
      detail: 'Sobre vendas aprovadas',
      icon: IconReceiptDollar,
    },
    {
      label: 'Orçamentos vencidos',
      value: String(data?.expiredCount || 0),
      detail: 'Proposta com a validade passada',
      icon: IconUrgent,
    },
  ] as const

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
        <CardTitle>Comercial</CardTitle>
        <div className="flex flex-wrap items-center gap-2">
          <PermissionGate permissions={['sale:quotation:view']}>
            <Button asChild type="button" size="sm" variant="neutralOutline">
              <Link href="/vendas/orcamentos">Ver orçamentos</Link>
            </Button>
          </PermissionGate>
          <PermissionGate
            requireAll
            permissions={['reports:sales:view', 'values:values:view']}
          >
            <Button asChild type="button" size="sm" variant="neutralOutline">
              <Link
                href={`/relatorios/vendas?startDate=${filters.startDate}&endDate=${filters.endDate}`}
              >
                Ver relatório
              </Link>
            </Button>
          </PermissionGate>
        </div>
      </CardHeader>
      <CardContent className="space-y-6 p-6">
        {/* A meta é dinheiro: só para quem vê valores */}
        {canSeeValues && <SalesGoalPanel />}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {isLoading
            ? Array.from({ length: 6 }, (_, index) => (
                <div key={index} className="flex items-center gap-3">
                  <Skeleton className="h-11 w-11 rounded-[10px]" />
                  <div className="min-w-0 space-y-1">
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-6 w-28" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                </div>
              ))
            : cards.map((card) => (
                <div key={card.label} className="flex items-center gap-3">
                  <Icon icon={card.icon} size="md" className="text-gray-600" />
                  <div className="min-w-0">
                    <p className="type-kpi-label truncate">{card.label}</p>
                    <p className="type-kpi-value truncate">{card.value}</p>
                    <p className="truncate text-xs text-gray">{card.detail}</p>
                  </div>
                </div>
              ))}
        </div>
      </CardContent>
    </Card>
  )
}
