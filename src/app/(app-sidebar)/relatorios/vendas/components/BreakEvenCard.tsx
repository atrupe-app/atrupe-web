'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'

// UI
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Progress } from '@/components/ui/progress'
import { Icon } from '@/components/ui/icon'

// Icons
import { IconScale } from '@tabler/icons-react'

// Actions
import { getSalesBreakEven } from '@/actions/sales-report'

// Utils
import { cn, formatCurrencyToBrl } from '@/lib/utils'
import { formatPercent } from '@/i18n/format'
import { DEFAULT_LOCALE } from '@/i18n/config'

// Types
import type { SearchParamsType } from '@/types/coreTypes'
import type { SalesBreakEven } from '../types'
import { BreakEvenLineChart } from './BreakEvenLineChart'

const percentOf = (value: number) => formatPercent(value, DEFAULT_LOCALE, 1)

function periodLabel(data: SalesBreakEven) {
  if (data.months === 1) return 'no mês'
  if (data.months) return `nos ${data.months} meses`
  // Período de um dia só: "no dia", e não "nos 1 dias do período"
  if (data.days === 1) return 'no dia'
  return `nos ${data.days} dias do período`
}

/**
 * Ponto de equilíbrio da empresa (PR-5): quanto precisa vender para pagar o
 * custo do mês da Base de custos, depois de tributação, comissão e custo
 * financeiro, e quanto já foi vendido no período. Conta simples, como a do
 * legado: não desconta o material de cada trabalho, e a tela diz isso.
 */
export function BreakEvenCard({ searchParams }: SearchParamsType) {
  const startDate = searchParams?.startDate as string | undefined
  const endDate = searchParams?.endDate as string | undefined
  const { data, isLoading } = useQuery({
    queryKey: ['sales-break-even', startDate, endDate],
    queryFn: () => getSalesBreakEven({ startDate, endDate }),
  })

  if (isLoading) {
    return (
      <Card className="p-6 rounded-xl space-y-3">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-6 w-full" />
        <Skeleton className="h-2 w-full" />
      </Card>
    )
  }
  if (!data) return null

  const filtered = Boolean(
    searchParams?.sellerId ||
      searchParams?.originId ||
      searchParams?.clientId ||
      searchParams?.serieId ||
      searchParams?.subCompanyId,
  )

  return (
    <Card className="p-6 rounded-xl space-y-4">
      <div className="flex items-center gap-3">
        <Icon icon={IconScale} size="md" className="text-gray-600" />
        <div className="flex flex-col">
          <span className="type-card-title">Ponto de equilíbrio</span>
          <span className="text-sm text-gray-500">
            Quanto a empresa precisa vender para pagar o custo do mês
            {filtered ? '. Da empresa inteira, sem os filtros acima' : ''}
          </span>
        </div>
      </div>

      {data.status === 'NO_COSTS' && (
        <p className="text-sm text-gray-600">
          A Base de custos ainda não tem o custo do mês.{' '}
          <Link href="/base-de-custos" className="text-brand-600 underline">
            Preencha a Base de custos
          </Link>{' '}
          para ver quanto a empresa precisa vender.
        </p>
      )}

      {data.status === 'CHARGES_TOO_HIGH' && (
        <p className="text-sm text-gray-600">
          Tributação, comissão e custo financeiro somam{' '}
          {percentOf(data.chargesPercent)} do preço: nenhuma venda paga o custo
          do mês.{' '}
          <Link href="/precificacao" className="text-brand-600 underline">
            Confira os parâmetros da Precificação
          </Link>
          .
        </p>
      )}

      {data.status === 'OK' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex flex-col">
              <span className="type-kpi-label">
                Precisa vender {periodLabel(data)}
              </span>
              <span className="type-kpi-value">
                {formatCurrencyToBrl(data.periodRequired)}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="type-kpi-label">Vendido no período</span>
              <span className="type-kpi-value">
                {formatCurrencyToBrl(data.sold)}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="type-kpi-label">
                {data.missing
                  ? 'Falta vender'
                  : 'Passou do ponto de equilíbrio'}
              </span>
              <span
                className={cn(
                  'type-kpi-value',
                  !data.missing && 'text-brand-600',
                )}
              >
                {data.missing
                  ? formatCurrencyToBrl(data.missing)
                  : formatCurrencyToBrl(data.sold - (data.periodRequired ?? 0))}
              </span>
            </div>
          </div>

          <div className="space-y-1">
            <Progress value={Math.min(100, data.reachedPercent ?? 0)} />
            <span className="text-xs text-gray-500">
              {percentOf(data.reachedPercent ?? 0)} do necessário
            </span>
          </div>

          {/* A receita dia a dia. As duas barras da primeira versão ficam
              guardadas em BreakEvenChart, para um dashboard (Maicol,
              28/11/2026) */}
          <BreakEvenLineChart
            data={data}
            startDate={startDate}
            endDate={endDate}
          />

          <p className="text-xs text-gray-500">
            Custo do mês na{' '}
            <Link href="/base-de-custos" className="underline">
              Base de custos
            </Link>
            : {formatCurrencyToBrl(data.fixedCost)}. Com{' '}
            {percentOf(data.chargesPercent)} de tributação, comissão e custo
            financeiro da{' '}
            <Link href="/precificacao" className="underline">
              Precificação
            </Link>
            , a empresa precisa vender{' '}
            {formatCurrencyToBrl(data.monthlyRequired)} por mês. A conta não
            desconta o material de cada trabalho.
          </p>
        </>
      )}
    </Card>
  )
}
