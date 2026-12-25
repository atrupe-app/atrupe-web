'use client'

// A rosca de composição (Maicol, 24 e 25/12/2026): do que um valor é feito,
// com o peso de cada parte. Um desenho só para todas as telas; nasceu na
// seção Precificação do patrimônio

// UI
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'

// Libs
import { cn, formatCurrencyToBrl } from '@/lib/utils'

// Third-party
import { Cell, Pie, PieChart } from 'recharts'

const CHART = {} satisfies ChartConfig

// Os tons do laranja que o resumo de precificação usa para o custo, do mais
// forte ao mais claro
export const COST_TONES = [
  'var(--warning-700)',
  'var(--warning-500)',
  'var(--warning-300)',
  'var(--warning-200)',
  'var(--warning-600)',
  'var(--warning-400)',
]

export type CompositionPart = {
  name: string
  value: number
  color?: string
}

interface Props {
  parts: CompositionPart[]
  // A legenda embaixo da rosca (quadro estreito) ou ao lado (quadro largo)
  side?: boolean
  // Como escrever o valor na dica; sem ela, em reais a partir de centavos
  format?: (value: number) => string
  className?: string
}

const percentOf = (value: number, total: number) =>
  `${((value / total) * 100).toFixed(1).replace('.', ',')}%`

export function CompositionDonut({
  parts,
  side,
  format = formatCurrencyToBrl,
  className,
}: Props) {
  const shown = parts
    .filter((part) => part.value > 0)
    .map((part, index) => ({
      ...part,
      color: part.color ?? COST_TONES[index % COST_TONES.length],
    }))
  const total = shown.reduce((sum, part) => sum + part.value, 0)
  if (!total) return null

  return (
    <div
      className={cn(
        'flex items-center gap-3',
        side ? 'flex-wrap gap-x-6' : 'flex-col',
        className,
      )}
    >
      <ChartContainer config={CHART} className="h-[130px] w-[130px] shrink-0">
        <PieChart>
          <ChartTooltip
            cursor={false}
            content={
              <ChartTooltipContent
                hideLabel
                formatter={(value, name) => `${name}: ${format(Number(value))}`}
              />
            }
          />
          <Pie
            data={shown}
            cx="50%"
            cy="50%"
            innerRadius={38}
            outerRadius={62}
            paddingAngle={shown.length > 1 ? 2 : 0}
            dataKey="value"
            nameKey="name"
          >
            {shown.map((part) => (
              <Cell key={part.name} fill={part.color} stroke="none" />
            ))}
          </Pie>
        </PieChart>
      </ChartContainer>
      <ul
        className={cn(
          'text-sm',
          side ? 'grid gap-x-8 gap-y-2 sm:grid-cols-2' : 'space-y-2',
        )}
      >
        {shown.map((part) => (
          <li key={part.name} className="flex items-center gap-2">
            <span
              aria-hidden
              className="h-3 w-3 shrink-0 rounded-sm"
              style={{ backgroundColor: part.color }}
            />
            <span className="text-gray-700">{part.name}</span>
            <span className="font-medium tabular-nums text-gray-900">
              {percentOf(part.value, total)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
