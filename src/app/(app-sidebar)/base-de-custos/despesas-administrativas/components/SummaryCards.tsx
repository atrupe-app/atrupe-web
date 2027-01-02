'use client'

// UI
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

// Types
import type { AdminExpensesTotals } from '../../types'

// Hooks / Store / Consts
import { formatCurrencyToBrl } from '@/lib/utils'

// Icons
import {
  IconPencil,
  IconFileText,
  IconCalculator,
  IconCurrencyReal,
} from '@tabler/icons-react'
import { Icon } from '@/components/ui/icon'

interface Props {
  totals?: AdminExpensesTotals
  isLoading: boolean
}

export function SummaryCards({ totals, isLoading }: Props) {
  const cards = [
    {
      icon: IconFileText,
      label: 'Contas na base',
      value: totals?.total ?? 0,
    },
    {
      icon: IconCalculator,
      label: 'Por média',
      value: totals?.byAverage ?? 0,
    },
    {
      icon: IconPencil,
      label: 'Manuais',
      value: totals?.manual ?? 0,
    },
    {
      icon: IconCurrencyReal,
      label: 'Custo mensal de referência',
      value: formatCurrencyToBrl(totals?.referenceValue),
    },
  ] as const

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => (
        // Em quatro colunas estreitas o valor passava da borda: o ícone vai
        // acima do texto, como na aba Patrimônios (01/01/2027)
        <Card
          key={card.label}
          className="p-5 flex items-center gap-3 rounded-xl lg:max-xl:flex-col lg:max-xl:items-start lg:max-xl:gap-2"
        >
          {isLoading ? (
            <>
              <Skeleton className="h-11 w-11 rounded-[10px] shrink-0" />
              <div className="flex flex-col min-w-0">
                <Skeleton className="h-4 w-28 mb-0.5" />
                <Skeleton className="h-6 w-24" />
              </div>
            </>
          ) : (
            <>
              <Icon icon={card.icon} size="md" className="text-gray-600" />
              <div className="flex flex-col min-w-0 lg:max-xl:flex-1 lg:max-xl:justify-between">
                <span className="type-kpi-label">{card.label}</span>
                <span className="type-kpi-value">{card.value}</span>
              </div>
            </>
          )}
        </Card>
      ))}
    </div>
  )
}
