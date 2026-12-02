'use client'

import { cn } from '@/lib/utils'

export type DashboardPeriod = 'current_month' | 'last_30_days' | 'next_30_days'

const periodOptions: { value: DashboardPeriod; label: string }[] = [
  { value: 'current_month', label: 'Mês atual' },
  { value: 'last_30_days', label: 'Últimos 30 dias' },
  { value: 'next_30_days', label: 'Próximos 30 dias' },
]

interface DashboardPeriodFilterProps {
  value: DashboardPeriod
  onChange: (value: DashboardPeriod) => void
}

// Grupo de botões alternáveis do Fluent 2 (ToggleButton): um contorno só, o
// período escolhido com o véu de seleção e o peso semibold
export function DashboardPeriodFilter({
  value,
  onChange,
}: DashboardPeriodFilterProps) {
  return (
    <div
      role="group"
      aria-label="Período"
      className="inline-flex flex-wrap gap-0.5 rounded border border-gray-300 bg-white p-0.5"
    >
      {periodOptions.map((option) => {
        const selected = value === option.value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              'h-7 rounded-sm px-3 text-sm text-gray-700 transition-colors hover:bg-fill-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-900',
              selected && 'bg-fill-selected font-semibold text-gray-900',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
