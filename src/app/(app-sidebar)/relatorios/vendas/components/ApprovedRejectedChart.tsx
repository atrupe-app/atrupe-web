'use client'

// React
import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'

// UI
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  ChartConfig,
  ChartTooltip,
  ChartContainer,
  ChartTooltipContent,
} from '@/components/ui/chart'

// Third-party
import { Bar, XAxis, YAxis, CartesianGrid, BarChart } from 'recharts'

// Actions
import { getApprovedRejected } from '@/actions/sales-report'

// Types
import type { SearchParamsType } from '@/types/coreTypes'

const chartConfig = {
  approved: {
    label: 'Aprovadas',
    color: '#6CE9A6',
  },
  canceled: {
    label: 'Canceladas',
    color: '#98A2B3',
  },
  expired: {
    label: 'Vencidas',
    color: '#FEC84B',
  },
  rejected: {
    label: 'Rejeitadas',
    color: '#F97066',
  },
} satisfies ChartConfig

interface ApprovedRejectedChartProps extends SearchParamsType {}

export function ApprovedRejectedChart({
  searchParams,
}: ApprovedRejectedChartProps) {
  // Always show last 6 months, independent of period filter
  const fixedRange = useMemo(() => {
    const now = new Date()
    const endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0) // last day of current month
    const startDate = new Date(now.getFullYear(), now.getMonth() - 5, 1) // first day of 6 months ago
    return {
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0],
    }
  }, [])

  const { data: approvedRejected = [], isLoading } = useQuery({
    queryKey: [
      'sales-approved-rejected',
      fixedRange.startDate,
      fixedRange.endDate,
      searchParams?.sellerId,
      searchParams?.originId,
      searchParams?.clientId,
      searchParams?.serieId,
      searchParams?.subCompanyId,
    ],
    queryFn: () =>
      getApprovedRejected({
        sellerId: searchParams?.sellerId as string,
        originId: searchParams?.originId as string,
        clientId: searchParams?.clientId as string,
        serieId: searchParams?.serieId as string,
        subCompanyId: searchParams?.subCompanyId as string,
        startDate: fixedRange.startDate,
        endDate: fixedRange.endDate,
      }),
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>Aprovadas x Não aprovadas</CardTitle>
      </CardHeader>
      <CardContent className="p-6">
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-[200px] w-full" />
            <div className="flex items-center justify-center gap-6">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-20" />
            </div>
          </div>
        ) : (
          <ChartContainer
            config={chartConfig}
            className="min-h-[200px] max-h-[250px] w-full"
          >
            <BarChart
              accessibilityLayer
              data={approvedRejected}
              barGap={2}
              margin={{
                left: 0,
                right: 0,
                top: 12,
                bottom: 0,
              }}
            >
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="label"
                tickLine={false}
                tickMargin={10}
                axisLine={false}
              />
              <YAxis tickLine={false} axisLine={false} domain={[0, 'auto']} />
              <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
              {/* ALT-13: a venda cancelada não é aprovada. Ela estava
                  empilhada junto das aprovadas, o que somava no gráfico um
                  dinheiro que não entrou. Agora as três situações que não
                  viraram venda ficam na mesma barra, cada uma com sua cor:
                  rejeitada, vencida e cancelada. O arredondamento fica na
                  última de cada pilha, que é o topo da barra */}
              <Bar
                dataKey="approved"
                stackId="aprovadas"
                fill="var(--color-approved)"
                radius={[4, 4, 0, 0]}
                barSize={12}
              />
              <Bar
                dataKey="rejected"
                stackId="naoAprovadas"
                fill="var(--color-rejected)"
                radius={[0, 0, 0, 0]}
                barSize={12}
              />
              <Bar
                dataKey="expired"
                stackId="naoAprovadas"
                fill="var(--color-expired)"
                radius={[0, 0, 0, 0]}
                barSize={12}
              />
              <Bar
                dataKey="canceled"
                stackId="naoAprovadas"
                fill="var(--color-canceled)"
                radius={[4, 4, 0, 0]}
                barSize={12}
              />
            </BarChart>
          </ChartContainer>
        )}
        {/* Legend */}
        <div className="flex flex-wrap items-center justify-center gap-6 mt-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-brand" />
            <span className="text-gray-600">Aprovadas</span>
          </div>
          <div className="flex items-center gap-2">
            <div
              className="w-3 h-3 rounded"
              style={{ backgroundColor: '#98A2B3' }}
            />
            <span className="text-gray-600">Canceladas</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-warning" />
            <span className="text-gray-600">Vencidas</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-error" />
            <span className="text-gray-600">Rejeitadas</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
