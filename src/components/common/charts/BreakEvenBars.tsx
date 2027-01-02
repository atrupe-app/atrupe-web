'use client'

// As barras do ponto de equilíbrio (PR-5), no formato da primeira versão do
// Atrupe, o VivaSign (Maicol, 28/11/2026 e 01/01/2027): um par de barras em
// pé. A da esquerda são as despesas: começa na despesa fixa (o custo do
// período da Base de custos) e cresce com as variáveis, que acompanham a
// venda. A da direita são as receitas. Quando a barra das receitas passa a
// das despesas, o período se pagou. Um eixo só, em reais.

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

export type BreakEvenVariable = {
  label: string
  // Em centavos, no período
  value: number
}

interface Props {
  // Sem título quando o quadro em volta já diz o que é
  title?: string
  // Em centavos, no período
  fixed: number
  // As despesas variáveis, na ordem em que sobem na barra (até três)
  variables: BreakEvenVariable[]
  revenue: number
  // A frase embaixo do gráfico
  children?: React.ReactNode
}

// As cores (Maicol, 01/01/2027): as despesas em tons de vermelho e laranja,
// do mais forte na base (a fixa) ao mais claro em cima; as receitas em verde.
// Pelas variáveis do tema, que têm o par do modo escuro
const FIXED = 'var(--chart-brand)'
const VARIABLES = [
  'var(--orange-400)',
  'var(--orange-300)',
  'var(--orange-200)',
]
const REVENUE = 'var(--success-600)'

// O eixo em valores curtos ("10 mil"): o quadro pode ser uma coluna estreita.
// O valor exato fica na legenda
export const axisText = (cents: number) => {
  const value = cents / 100
  const short = (amount: number) =>
    amount.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
  if (Math.abs(value) < 1_000) return short(Math.round(value))
  if (Math.abs(value) < 1_000_000) return `${short(value / 1_000)} mil`
  return `${short(value / 1_000_000)} mi`
}

export function BreakEvenBars({
  title,
  fixed,
  variables,
  revenue,
  children,
}: Props) {
  const shown = variables.slice(0, VARIABLES.length)
  // As faixas da barra das despesas, de baixo para cima
  const parts = [
    { key: 'fixed', label: 'Despesa fixa', color: FIXED, value: fixed },
    ...shown.map((variable, index) => ({
      key: `variable${index}`,
      label: variable.label,
      color: VARIABLES[index],
      value: variable.value,
    })),
  ]
  const config: ChartConfig = {
    ...Object.fromEntries(
      parts.map((part) => [part.key, { label: part.label, color: part.color }]),
    ),
    revenue: { label: 'Receitas', color: REVENUE },
  }
  // As despesas numa barra e as receitas na outra, no mesmo eixo
  const bars = [
    {
      name: 'Despesas',
      ...Object.fromEntries(parts.map((part) => [part.key, part.value])),
      revenue: 0,
    },
    {
      name: 'Receitas',
      ...Object.fromEntries(parts.map((part) => [part.key, 0])),
      revenue,
    },
  ]
  // A ponta arredondada fica na faixa de cima que tem valor
  const top = [...parts].reverse().find((part) => part.value > 0)?.key

  return (
    <div className="space-y-3">
      {title && <p className="text-sm font-medium text-gray-800">{title}</p>}
      <div className="space-y-4">
        <ChartContainer config={config} className="h-[260px] w-full">
          <BarChart
            accessibilityLayer
            data={bars}
            barCategoryGap="16%"
            margin={{ left: 0, right: 4, top: 12, bottom: 4 }}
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
              tickFormatter={axisText}
              width={52}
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
            {parts.map((part) => (
              <Bar
                key={part.key}
                dataKey={part.key}
                stackId="total"
                fill={part.color}
                stroke="#fff"
                strokeWidth={2}
                radius={part.key === top ? [4, 4, 0, 0] : undefined}
                isAnimationActive={false}
              />
            ))}
            <Bar
              dataKey="revenue"
              stackId="total"
              fill={REVENUE}
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />
          </BarChart>
        </ChartContainer>

        {/* A legenda traz os valores, um por linha. Numa coluna estreita o
            nome não quebra no meio: o valor desce para a linha de baixo */}
        <ul className="space-y-1.5">
          {[
            ...parts,
            {
              key: 'revenue',
              label: 'Receitas',
              color: REVENUE,
              value: revenue,
            },
          ].map((item) => (
            <li
              key={item.key}
              className="flex flex-wrap items-center gap-x-3 text-sm"
            >
              <span className="flex items-center gap-2 whitespace-nowrap text-gray-600">
                <span
                  aria-hidden
                  className="h-3 w-3 shrink-0 rounded-[3px]"
                  style={{ backgroundColor: item.color }}
                />
                {item.label}
              </span>
              <span className="ml-auto whitespace-nowrap font-medium tabular-nums text-gray-900">
                {formatCurrencyToBrl(item.value)}
              </span>
            </li>
          ))}
        </ul>
        {children && <p className="text-xs text-gray-500">{children}</p>}
      </div>
    </div>
  )
}
