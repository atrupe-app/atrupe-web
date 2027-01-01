'use client'

// O total pago nas contas da lista, mês a mês, com o custo mensal de
// referência numa linha (Maicol, 01/01/2027). Ao lado da rosca: ela mostra com
// o que se gasta; aqui, como o gasto vem andando. Soma os mesmos meses das
// barrinhas de cada conta

// UI
import {
  ChartTooltip,
  ChartContainer,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'

// Components
import { axisText } from '@/components/common/charts/BreakEvenBars'

// Types
import type { AdminExpenseAccount } from '../../types'

// Hooks / Store / Consts
import { formatCurrencyToBrl } from '@/lib/utils'
import { formatReferenceMonth } from '../../reference-month'

// Third-party
import {
  Bar,
  XAxis,
  YAxis,
  BarChart,
  CartesianGrid,
  ReferenceLine,
} from 'recharts'

const CONFIG = {
  paid: { label: 'Pago no mês', color: 'var(--warning-500)' },
} satisfies ChartConfig

interface Props {
  accounts: AdminExpenseAccount[]
  // O último dos meses, em AAAA-MM
  referenceMonth: string
}

export function MonthlyPaidChart({ accounts, referenceMonth }: Props) {
  const [year, month] = referenceMonth.split('-').map(Number)
  const size = Math.max(0, ...accounts.map((account) => account.months.length))
  const bars = Array.from({ length: size }, (_, index) => {
    const date = new Date(year, month - size + index, 1)
    return {
      month: formatReferenceMonth(
        `${date.getFullYear()}-${date.getMonth() + 1}`,
      ),
      paid: accounts.reduce(
        (sum, account) => sum + (account.months[index] ?? 0),
        0,
      ),
    }
  })
  if (!year || !bars.some((bar) => bar.paid > 0)) return null

  const reference = accounts.reduce(
    (sum, account) => sum + (account.referenceValue ?? 0),
    0,
  )

  return (
    // Sem espaço para os dois lado a lado, a rosca desce para a linha de baixo
    <div className="min-w-[min(100%,420px)] flex-1">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <p className="text-sm font-medium text-gray-700">
          Pago nos últimos 12 meses
        </p>
        <p className="flex items-center gap-2 text-sm text-gray-700">
          <span
            aria-hidden
            className="w-5 border-t-2 border-dashed border-gray-600"
          />
          Custo mensal de referência
          <span className="font-medium tabular-nums text-gray-900">
            {formatCurrencyToBrl(reference)}
          </span>
        </p>
      </div>
      <ChartContainer config={CONFIG} className="h-[160px] w-full">
        <BarChart
          accessibilityLayer
          data={bars}
          barCategoryGap="24%"
          margin={{ left: 0, right: 4, top: 8, bottom: 0 }}
        >
          <CartesianGrid vertical={false} strokeDasharray="3 3" />
          <XAxis
            dataKey="month"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            tickFormatter={(value: string) => value.slice(0, 3)}
          />
          <YAxis
            width={52}
            tickCount={4}
            tickLine={false}
            axisLine={false}
            tickFormatter={axisText}
          />
          <ChartTooltip
            content={
              <ChartTooltipContent
                formatter={(value) => formatCurrencyToBrl(Number(value))}
              />
            }
          />
          <Bar
            dataKey="paid"
            fill="var(--color-paid)"
            radius={[4, 4, 0, 0]}
            maxBarSize={32}
            isAnimationActive={false}
          />
          {reference > 0 && (
            <ReferenceLine
              y={reference}
              stroke="var(--gray-600)"
              strokeWidth={2}
              strokeDasharray="5 4"
              ifOverflow="extendDomain"
            />
          )}
        </BarChart>
      </ChartContainer>
    </div>
  )
}
