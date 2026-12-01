'use client'

import { Bar, BarChart, Cell, LabelList, XAxis } from 'recharts'

import { ChartConfig, ChartContainer } from '@/components/ui/chart'

import { dayLabel } from './day-label'

const chartConfig = { count: { label: 'Quantidade' } } satisfies ChartConfig

/**
 * As colunas dos próximos dias (contas ou entregas): a quantidade de cada
 * dia, com hoje em destaque.
 */
export function DayColumns({
  days,
  today,
  color,
}: {
  days: { date: string; count: number }[]
  today: string
  color: string
}) {
  const data = days.map((day) => ({
    ...day,
    label: dayLabel(day.date, today),
  }))
  return (
    <ChartContainer config={chartConfig} className="h-[170px] w-full">
      <BarChart accessibilityLayer data={data} margin={{ top: 22 }}>
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
        />
        <Bar dataKey="count" radius={[5, 5, 0, 0]} maxBarSize={56}>
          {data.map((day) => (
            <Cell
              key={day.date}
              fill={day.date === today ? 'var(--gray-900)' : color}
            />
          ))}
          <LabelList
            dataKey="count"
            position="top"
            className="fill-gray-900 text-xs font-medium"
          />
        </Bar>
      </BarChart>
    </ChartContainer>
  )
}
