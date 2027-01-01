'use client'

// As barras do ponto de equilíbrio (PR-5), como as da primeira versão do
// Atrupe (Maicol, 28/11/2026). A barra da despesa começa na despesa fixa (o
// custo do mês da Base de custos) e cresce com a variável, que acompanha a
// venda (tributação, comissão e custo financeiro da Precificação). A da
// receita é o que foi vendido. Quando a barra da receita passa a da despesa,
// o período se pagou. Um eixo só, em reais.
//
// Um par de barras para a empresa inteira (o gráfico guardado do relatório
// de vendas) ou um par por setor, lado a lado (Resultado por setor,
// 01/01/2027).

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

export type BreakEvenGroup = {
  name: string
  // Em centavos, no período
  fixed: number
  variable: number
  revenue: number
}

interface Props {
  title: string
  groups: BreakEvenGroup[]
  // Um par de barras por grupo, com o nome dele no eixo. Sem isto, o grupo
  // único vira as duas barras "Despesa" e a da receita
  grouped?: boolean
  // O nome do que foi vendido: a receita inteira ou só o serviço do setor
  revenueLabel?: string
  // A frase embaixo do gráfico
  children?: React.ReactNode
}

const FIXED = '#475467'
const VARIABLE = '#98A2B3'
const REVENUE = 'var(--chart-brand)'

function Legend({
  color,
  label,
  value,
}: {
  color: string
  label: string
  value?: number
}) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <span
        className="h-3 w-3 shrink-0 rounded-[3px]"
        style={{ backgroundColor: color }}
      />
      <span className="text-gray-600">{label}</span>
      {value !== undefined && (
        <span className="font-medium tabular-nums text-gray-900">
          {formatCurrencyToBrl(value)}
        </span>
      )}
    </div>
  )
}

export function BreakEvenBars({
  title,
  groups,
  grouped,
  revenueLabel = 'Receita',
  children,
}: Props) {
  const config: ChartConfig = {
    fixed: { label: 'Despesa fixa', color: FIXED },
    variable: { label: 'Despesa variável', color: VARIABLE },
    revenue: { label: revenueLabel, color: REVENUE },
  }
  const [only] = groups
  // Um grupo só: a despesa numa barra e o vendido na outra. Vários: as duas
  // barras de cada um, lado a lado
  const single = !grouped && groups.length === 1
  const bars = single
    ? [
        {
          name: 'Despesa',
          fixed: only.fixed,
          variable: only.variable,
          revenue: 0,
        },
        { name: revenueLabel, fixed: 0, variable: 0, revenue: only.revenue },
      ]
    : groups
  if (!bars.length) return null
  const expenseStack = single ? 'total' : 'expense'
  const revenueStack = single ? 'total' : 'revenue'

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-gray-800">{title}</p>
      <div className="space-y-3">
        <ChartContainer config={config} className="h-[260px] w-full">
          <BarChart
            accessibilityLayer
            data={bars}
            barCategoryGap="22%"
            barGap={4}
            margin={{ left: 12, right: 12, top: 12, bottom: 4 }}
          >
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis
              dataKey="name"
              tickLine={false}
              tickMargin={10}
              axisLine={false}
              interval={0}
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
              stackId={expenseStack}
              fill="var(--color-fixed)"
              stroke="#fff"
              strokeWidth={2}
              isAnimationActive={false}
            />
            <Bar
              dataKey="variable"
              stackId={expenseStack}
              fill="var(--color-variable)"
              stroke="#fff"
              strokeWidth={2}
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />
            <Bar
              dataKey="revenue"
              stackId={revenueStack}
              fill="var(--color-revenue)"
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />
          </BarChart>
        </ChartContainer>

        {/* Com um grupo só, a legenda traz os valores; com vários, eles
            estão na tabela */}
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <Legend
            color={FIXED}
            label="Despesa fixa"
            value={single ? only.fixed : undefined}
          />
          <Legend
            color={VARIABLE}
            label="Despesa variável"
            value={single ? only.variable : undefined}
          />
          <Legend
            color={REVENUE}
            label={revenueLabel}
            value={single ? only.revenue : undefined}
          />
        </div>
        {children && <p className="text-xs text-gray-500">{children}</p>}
      </div>
    </div>
  )
}
