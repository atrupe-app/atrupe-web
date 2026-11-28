'use client'

// O gráfico do ponto de equilíbrio (PR-5; Maicol, 27 e 28/11/2026): a
// receita do período, somada dia a dia, contra a despesa (o custo do mês da
// Base de custos) e contra o ponto de equilíbrio (a venda que paga esse
// custo depois dos encargos). Onde a linha da receita cruza a do ponto de
// equilíbrio, o período se pagou. Um eixo só, em reais; as duas referências
// têm o nome escrito na própria linha.

import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'

// UI
import { Skeleton } from '@/components/ui/skeleton'
import {
  ChartConfig,
  ChartTooltip,
  ChartContainer,
  ChartTooltipContent,
} from '@/components/ui/chart'

// Third-party
import {
  Line,
  XAxis,
  YAxis,
  LineChart,
  CartesianGrid,
  ReferenceLine,
} from 'recharts'

// Actions
import { getSalesEvolution } from '@/actions/sales-report'

// Utils
import { formatCurrencyToBrl } from '@/lib/utils'

// Types
import type { SalesBreakEven, SalesEvolutionResponse } from '../types'

const config: ChartConfig = {
  revenue: { label: 'Receita acumulada', color: 'var(--chart-brand)' },
}

export function BreakEvenChart({
  data,
  startDate,
  endDate,
}: {
  data: SalesBreakEven
  startDate?: string
  endDate?: string
}) {
  // A receita da empresa inteira, como o card: só o período vale
  const { data: evolution, isLoading } = useQuery<SalesEvolutionResponse>({
    queryKey: ['sales-evolution', startDate, endDate, 'break-even'],
    queryFn: () =>
      getSalesEvolution({
        startDate: startDate as string,
        endDate: endDate as string,
      } as never),
  })

  const points = useMemo(() => {
    let total = 0
    return (evolution?.data ?? []).map((row) => {
      total += row.approved ?? 0
      return { day: row.day, revenue: total }
    })
  }, [evolution])

  // A despesa do período: o custo do mês, pelos meses ou pelos dias
  const cost = Math.round(
    data.fixedCost * (data.months ?? Math.max(data.days, 1) / 30),
  )
  const required = data.periodRequired ?? 0

  if (isLoading) return <Skeleton className="h-[260px] w-full" />
  // Na comparação de anos não há uma receita só para somar
  if (evolution?.mode === 'yearly' || points.length < 2) return null

  const top = Math.max(required, cost, points[points.length - 1].revenue)

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-gray-800">
        Receita e despesa do período
      </p>
      <ChartContainer
        config={config}
        className="min-h-[220px] max-h-[280px] w-full"
      >
        <LineChart
          accessibilityLayer
          data={points}
          margin={{ left: 12, right: 12, top: 16, bottom: 8 }}
        >
          <CartesianGrid vertical={false} strokeDasharray="3 3" />
          <XAxis
            dataKey="day"
            tickLine={false}
            tickMargin={10}
            axisLine={false}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            domain={[0, Math.ceil(top * 1.08)]}
            tickFormatter={(value) => formatCurrencyToBrl(value)}
            width={90}
          />
          <ChartTooltip
            content={
              <ChartTooltipContent
                formatter={(value) => (
                  <div className="flex w-full items-center justify-between gap-8">
                    <span className="text-gray">Receita acumulada</span>
                    <span className="font-medium tabular-nums">
                      {formatCurrencyToBrl(value as number)}
                    </span>
                  </div>
                )}
              />
            }
          />
          <ReferenceLine
            y={cost}
            stroke="var(--color-gray-400, #98A2B3)"
            strokeDasharray="4 4"
            label={{
              value: `Despesa (custo do mês) ${formatCurrencyToBrl(cost)}`,
              position: 'insideBottomLeft',
              fill: 'var(--color-gray-600, #475467)',
              fontSize: 11,
            }}
          />
          <ReferenceLine
            y={required}
            stroke="var(--color-gray-700, #344054)"
            label={{
              value: `Ponto de equilíbrio ${formatCurrencyToBrl(required)}`,
              position: 'insideTopLeft',
              fill: 'var(--color-gray-700, #344054)',
              fontSize: 11,
            }}
          />
          <Line
            dataKey="revenue"
            type="monotone"
            stroke="var(--color-revenue)"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4, strokeWidth: 2 }}
          />
        </LineChart>
      </ChartContainer>
      <p className="text-xs text-gray-500">
        A linha é a venda aprovada somada dia a dia. Quando ela passa do ponto
        de equilíbrio, o período pagou o custo do mês e os encargos.
      </p>
    </div>
  )
}
