'use client'

import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
} from 'recharts'

import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'

import { formatCompactBrl } from '@/app/(app-sidebar)/relatorios/vendas/components/ranking-chart-layout'

import { useDashboardValues } from '../DashboardValuesContext'

const chartConfig = {
  sold: { label: 'Vendido acumulado', color: 'var(--chart-brand)' },
  pace: { label: 'Ritmo da meta', color: 'var(--gray-900)' },
} satisfies ChartConfig

/**
 * O vendido acumulado dia a dia contra o ritmo da meta pelos dias úteis
 * (Maicol, 01/12/2026), no jeito do gráfico do ponto de equilíbrio: a área
 * acima da linha tracejada é venda acima da meta.
 */
export function GoalChart({
  pace,
  goal,
}: {
  pace: { date: string; share: number; sold: number | null }[]
  goal: number | null
}) {
  const { formatValue, maskText } = useDashboardValues()
  const data = pace.map((point) => ({
    day: Number(point.date.slice(8)),
    sold: point.sold,
    pace: goal != null ? Math.round(goal * point.share * 100) / 100 : null,
  }))

  return (
    <>
      <ChartContainer
        config={chartConfig}
        className="min-h-[200px] max-h-[240px] w-full"
      >
        <ComposedChart
          accessibilityLayer
          data={data}
          margin={{ left: 0, right: 12, top: 12, bottom: 0 }}
        >
          <CartesianGrid vertical={false} strokeDasharray="3 3" />
          <XAxis
            dataKey="day"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            interval={1}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tickFormatter={(value) => maskText(formatCompactBrl(value))}
            width={80}
          />
          <ChartTooltip
            cursor={false}
            content={
              <ChartTooltipContent
                labelFormatter={(_, payload) =>
                  `Dia ${payload?.[0]?.payload?.day ?? ''}`
                }
                formatter={(value, name) => (
                  <div className="flex w-full items-center justify-between gap-8">
                    <span className="text-gray">
                      {chartConfig[name as keyof typeof chartConfig]?.label}
                    </span>
                    <span className="font-medium tabular-nums">
                      {formatValue(value as number)}
                    </span>
                  </div>
                )}
              />
            }
          />
          <Area
            dataKey="sold"
            type="monotone"
            stroke="var(--color-sold)"
            strokeWidth={3}
            fill="var(--color-sold)"
            fillOpacity={0.14}
            connectNulls={false}
          />
          {goal != null && (
            <Line
              dataKey="pace"
              type="linear"
              stroke="var(--color-pace)"
              strokeWidth={1.5}
              strokeDasharray="6 5"
              dot={false}
            />
          )}
        </ComposedChart>
      </ChartContainer>
      <div className="mt-3 flex flex-wrap items-center gap-6 text-sm text-gray-600">
        <span className="flex items-center gap-2">
          <i className="h-3 w-3 rounded bg-brand-500" />
          Vendido acumulado
        </span>
        {goal != null && (
          <span className="flex items-center gap-2">
            <i className="w-4 border-t-2 border-dashed border-gray-900" />
            Ritmo da meta (dias úteis)
          </span>
        )}
      </div>
    </>
  )
}
