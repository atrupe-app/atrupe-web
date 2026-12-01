'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import { Skeleton } from '@/components/ui/skeleton'
import { PermissionGate } from '@/components/common/PermissionGate'

import { getDfcRevenueExpenseChart } from '@/actions/dfc-report'
import { formatCompactBrl } from '@/app/(app-sidebar)/relatorios/vendas/components/ranking-chart-layout'

import { useDashboardValues } from './DashboardValuesContext'

// As mesmas cores do gráfico do DFC
const chartConfig = {
  revenue: { label: 'Receitas', color: '#6CE9A6' },
  expenses: { label: 'Despesas', color: '#F97066' },
} satisfies ChartConfig

const key = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

/**
 * Receitas × despesas dos últimos seis meses: o mesmo gráfico do DFC, pelo
 * realizado, resumido no painel.
 */
export function RevenueExpenseChart() {
  const { formatValue, maskText } = useDashboardValues()
  const now = new Date()
  const startDate = key(new Date(now.getFullYear(), now.getMonth() - 5, 1))
  const endDate = key(new Date(now.getFullYear(), now.getMonth() + 1, 0))

  const { data = [], isLoading } = useQuery({
    queryKey: ['dashboard-revenue-expense', startDate, endDate],
    queryFn: () =>
      getDfcRevenueExpenseChart({ startDate, endDate, regime: 'realizado' }),
  })

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-3">
        <CardTitle>Receitas x Despesas</CardTitle>
        <PermissionGate permissions={['reports:dfc:view']}>
          <Button asChild type="button" size="sm" variant="neutralOutline">
            <Link href="/relatorios/dfc">Ver DFC</Link>
          </Button>
        </PermissionGate>
      </CardHeader>
      <CardContent className="p-6">
        {isLoading ? (
          <Skeleton className="h-[240px] w-full" />
        ) : !Array.isArray(data) || !data.length ? (
          <div className="flex h-[240px] items-center justify-center text-sm text-gray">
            Nenhum recebimento ou pagamento nos últimos seis meses.
          </div>
        ) : (
          <>
            <ChartContainer
              config={chartConfig}
              className="min-h-[200px] max-h-[240px] w-full"
            >
              <BarChart accessibilityLayer data={data} barGap={2}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  tickMargin={10}
                  axisLine={false}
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
                      formatter={(value, name) => (
                        <div className="flex w-full items-center justify-between gap-8">
                          <span className="text-gray">
                            {
                              chartConfig[name as keyof typeof chartConfig]
                                ?.label
                            }
                          </span>
                          <span className="font-medium tabular-nums">
                            {formatValue(Math.abs(value as number))}
                          </span>
                        </div>
                      )}
                    />
                  }
                />
                <Bar
                  dataKey="revenue"
                  fill="var(--color-revenue)"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="expenses"
                  fill="var(--color-expenses)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ChartContainer>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-6 text-sm text-gray-600">
              <span className="flex items-center gap-2">
                <i className="h-3 w-3 rounded bg-success-400" />
                Receitas
              </span>
              <span className="flex items-center gap-2">
                <i className="h-3 w-3 rounded bg-error" />
                Despesas
              </span>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
