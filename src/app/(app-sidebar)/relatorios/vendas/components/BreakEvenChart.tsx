'use client'

// O gráfico do ponto de equilíbrio (PR-5), como o da primeira versão do
// Atrupe (Maicol, 28/11/2026): duas barras. A da despesa começa na despesa
// fixa (o custo do mês da Base de custos) e cresce com a variável, que
// acompanha a venda (tributação, comissão e custo financeiro da
// Precificação). A da receita é o que foi vendido. Quando a barra da receita
// passa a da despesa, o período se pagou: é a mesma conta do card, vista de
// outro jeito. Um eixo só, em reais.
//
// Guardado: saiu do relatório de vendas em 28/11/2026 (lá fica a receita dia
// a dia) e espera um dashboard, onde o gráfico menor cabe melhor.

// UI
import {
  ChartConfig,
  ChartTooltip,
  ChartContainer,
  ChartTooltipContent,
} from '@/components/ui/chart'

// Third-party
import { Bar, XAxis, YAxis, BarChart, CartesianGrid } from 'recharts'

// Utils
import { formatCurrencyToBrl } from '@/lib/utils'

// Types
import type { SalesBreakEven } from '../types'

const config: ChartConfig = {
  fixed: { label: 'Despesa fixa', color: '#475467' },
  variable: { label: 'Despesa variável', color: '#98A2B3' },
  revenue: { label: 'Receita', color: 'var(--chart-brand)' },
}

function Legend({
  color,
  label,
  value,
}: {
  color: string
  label: string
  value: number
}) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <span
        className="h-3 w-3 shrink-0 rounded-[3px]"
        style={{ backgroundColor: color }}
      />
      <span className="text-gray-600">{label}</span>
      <span className="font-medium tabular-nums text-gray-900">
        {formatCurrencyToBrl(value)}
      </span>
    </div>
  )
}

export function BreakEvenChart({ data }: { data: SalesBreakEven }) {
  // A despesa fixa do período: o custo do mês, pelos meses ou pelos dias
  const fixed = Math.round(
    data.fixedCost * (data.months ?? Math.max(data.days, 1) / 30),
  )
  // A variável acompanha a venda: o que sai de cada real vendido
  const variable = Math.round((data.sold * data.chargesPercent) / 100)
  const revenue = data.sold

  const bars = [
    { name: 'Despesa', fixed, variable, revenue: 0 },
    { name: 'Receita', fixed: 0, variable: 0, revenue },
  ]

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-gray-800">
        Despesa e receita do período
      </p>
      <div className="space-y-3">
        <ChartContainer config={config} className="h-[260px] w-full">
          <BarChart
            accessibilityLayer
            data={bars}
            barCategoryGap="22%"
            margin={{ left: 12, right: 12, top: 12, bottom: 4 }}
          >
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis
              dataKey="name"
              tickLine={false}
              tickMargin={10}
              axisLine={false}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) => formatCurrencyToBrl(value)}
              width={96}
            />
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  formatter={(value, name) =>
                    Number(value) > 0 ? (
                      <div className="flex w-full items-center justify-between gap-8">
                        <span className="text-gray">
                          {config[name as keyof typeof config]?.label}
                        </span>
                        <span className="font-medium tabular-nums">
                          {formatCurrencyToBrl(value as number)}
                        </span>
                      </div>
                    ) : null
                  }
                />
              }
            />
            <Bar
              dataKey="fixed"
              stackId="total"
              fill="var(--color-fixed)"
              stroke="#fff"
              strokeWidth={2}
              isAnimationActive={false}
            />
            <Bar
              dataKey="variable"
              stackId="total"
              fill="var(--color-variable)"
              stroke="#fff"
              strokeWidth={2}
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />
            <Bar
              dataKey="revenue"
              stackId="total"
              fill="var(--color-revenue)"
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />
          </BarChart>
        </ChartContainer>

        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <Legend color="#475467" label="Despesa fixa" value={fixed} />
          <Legend color="#98A2B3" label="Despesa variável" value={variable} />
          <Legend color="var(--chart-brand)" label="Receita" value={revenue} />
        </div>
        <p className="text-xs text-gray-500">
          A despesa fixa é o custo do mês. A variável cresce com a venda:
          tributação, comissão e custo financeiro.
        </p>
      </div>
    </div>
  )
}
