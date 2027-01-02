'use client'

// As barras do ponto de equilíbrio da empresa, ao lado dos cartões, embaixo
// do "Geral" (Maicol, 01/01/2027): ocupa a coluna que sobrava vazia. No
// formato do VivaSign (Vendas × Empresa): à esquerda as despesas, começando
// na despesa fixa e crescendo com as variáveis; à direita as receitas. A
// consulta é a do quadro "Custo e ponto de equilíbrio por setor", que o
// react-query faz uma vez só. Só no plano com a Base de custos e para quem
// a vê: sem isso a API não responde e o cartão não aparece.

// React / Next
import { useQuery } from '@tanstack/react-query'

// UI
import { Card } from '@/components/ui/card'
import { Icon as UiIcon } from '@/components/ui/icon'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'

// Components
import { BreakEvenBars } from '@/components/common/charts/BreakEvenBars'

// Actions
import { getSectorBreakEven } from '@/actions/sector-report'

// Types
import type { SearchParamsType } from '@/types/coreTypes'

// Utils
import { periodFiltersOf } from '../period'

// Icons
import { IconChartBar } from '@tabler/icons-react'

export function SectorBreakEvenChart({ searchParams }: SearchParamsType) {
  const filters = periodFiltersOf(searchParams)
  const { data, isLoading } = useQuery({
    queryKey: ['sector-break-even', filters],
    queryFn: () => getSectorBreakEven(filters),
  })

  if (isLoading) {
    return (
      <Card className="space-y-3 p-6">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-2/3" />
      </Card>
    )
  }
  if (!data) return null

  // A despesa fixa é o custo do mês da empresa, pelos meses ou pelos dias do
  // período. As variáveis acompanham a venda: o custo do material e do
  // terceirizado gravado nas vendas, e o que sai de cada real vendido
  // (tributação, comissão e custo financeiro da Precificação)
  const { company } = data
  const periodFactor = data.months ?? Math.max(data.days, 1) / 30
  const fixed = Math.round(company.fixedCost * periodFactor)
  if (!(fixed > 0) && !(company.sold > 0)) return null

  return (
    <Card className="p-6">
      <div className="mb-4 flex items-center gap-3">
        <UiIcon icon={IconChartBar} size="md" className="text-gray-600" />
        <span className="font-semibold text-gray-900">Ponto de equilíbrio</span>
      </div>
      <Separator />
      <div className="mt-6">
        <BreakEvenBars
          fixed={fixed}
          variables={[
            {
              label: 'Material e terceirizado',
              value: company.materialCost + company.outsourcedCost,
            },
            {
              label: 'Despesas da venda',
              value: Math.round((company.sold * data.chargesPercent) / 100),
            },
          ]}
          revenue={company.sold}
        >
          A despesa fixa é o custo da empresa no período. As despesas da venda
          são a tributação, a comissão e o custo financeiro.
        </BreakEvenBars>
      </div>
    </Card>
  )
}
