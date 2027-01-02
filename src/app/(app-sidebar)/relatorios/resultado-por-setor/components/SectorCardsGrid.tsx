'use client'

import { useQuery } from '@tanstack/react-query'

// UI
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

// Icons
import { sectorIcons } from '@/consts/sectors'
import { IconLayoutGrid } from '@tabler/icons-react'
import { Icon as UiIcon, ICON_SIZE, ICON_STROKE } from '@/components/ui/icon'

// Actions
import { getSectorResults } from '@/actions/sector-report'

// Components
import { UnknownCostAlert } from '../../UnknownCostAlert'

// Utils
import { formatCurrencyToBrl } from '@/lib/utils'
import { periodFiltersOf } from '../period'
import { costFigure, costUnknown, NO_COST } from '../../unknown-cost'

// Types
import type { SectorPortion, SectorResult } from '../types'
import type { SearchParamsType } from '@/types/coreTypes'
import { Separator } from '@/components/ui/separator'

// Com a base de custos (PRO em diante) e a permissão do resultado da venda,
// a API manda o custo gravado nas vendas e o que sobra (01/01/2027): o cartão
// mostra vendas, custo e resultado. Sem isso, só as vendas: "Resultado" é o
// nome do que sobra depois do custo (Maicol, 02/01/2027)
function Figures({
  value,
  cost,
  result,
  unknown,
  parts,
  strong,
}: {
  value: number
  cost?: number
  result?: number
  // Quanto da venda está sem custo conhecido (02/01/2027)
  unknown?: number
  // A venda por natureza, como no legado: o que o setor cobrou pelo próprio
  // trabalho separado do material e do terceirizado
  parts?: {
    work?: SectorPortion
    material?: SectorPortion
    outsourced?: SectorPortion
  }
  strong?: boolean
}) {
  const label = strong ? 'type-kpi-label' : 'text-sm text-gray'
  const figure = strong ? 'type-kpi-value' : 'text-sm'
  if (cost === undefined || result === undefined) {
    return (
      <div className="flex items-center justify-between mt-8">
        <span className={label}>Vendas</span>
        <span className={`${figure} text-success-700`}>
          {formatCurrencyToBrl(value)}
        </span>
      </div>
    )
  }
  // Sem nenhum custo conhecido, o custo e o resultado não são R$ 0,00 nem
  // 100% da venda: ficam com `-`
  const noCost = costUnknown(cost, unknown)
  const margin = !noCost && value > 0 ? (result / value) * 100 : null
  return (
    <div className="mt-6 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm text-gray">Vendas</span>
        <span className="text-sm text-gray-900">
          {formatCurrencyToBrl(value)}
        </span>
      </div>
      {/* Do que a venda é feita: só aparece no setor que vendeu. O
          terceirizado, só quando houve */}
      {value > 0 &&
        parts?.work &&
        (
          [
            // O serviço do setor: o que ele cobrou por máquina e mão de obra
            ['Serviço', parts.work.value],
            ['Material', parts.material?.value ?? 0],
            ['Terceirizado', parts.outsourced?.value ?? 0],
          ] as const
        )
          .filter(([name, part]) => name !== 'Terceirizado' || part > 0)
          .map(([name, part]) => (
            <div
              key={name}
              className="flex items-center justify-between gap-3 pl-3"
            >
              <span className="text-sm text-gray">{name}</span>
              <span className="whitespace-nowrap text-sm text-gray-700">
                {formatCurrencyToBrl(part)}
              </span>
            </div>
          ))}
      <div className="flex items-center justify-between">
        <span className="text-sm text-gray">Custo</span>
        <span className="text-sm text-gray-900">
          {costFigure(cost, noCost)}
        </span>
      </div>
      {/* Quanto da venda está sem custo conhecido: o resultado conta essa
          parte como se não tivesse custo */}
      {(unknown ?? 0) > 0 && (
        <div className="flex items-center justify-between gap-3 pl-3">
          <span className="text-sm text-warning-700">Vendas sem custo</span>
          <span className="whitespace-nowrap text-sm text-warning-700">
            {formatCurrencyToBrl(unknown ?? 0)}
          </span>
        </div>
      )}
      {/* A margem embaixo do valor: ao lado, os dois não cabem no cartão */}
      <div className="flex items-baseline justify-between gap-3">
        <span className={label}>Resultado</span>
        <span className="text-right">
          <span
            className={`${figure} block whitespace-nowrap ${
              noCost
                ? 'text-gray'
                : result < 0
                  ? 'text-error-700'
                  : 'text-success-700'
            }`}
          >
            {noCost ? NO_COST : formatCurrencyToBrl(result)}
          </span>
          {margin !== null && (
            <span className="block text-xs text-gray">
              {margin.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%
            </span>
          )}
        </span>
      </div>
    </div>
  )
}

function SectorCard({ sector }: { sector: SectorResult }) {
  const sectorConfig = sectorIcons[sector.icon]
  const Icon = sectorConfig?.icon

  return (
    <Card className="p-6">
      <div className="flex items-center gap-3 mb-4">
        <UiIcon
          icon={Icon ?? IconLayoutGrid}
          size="md"
          className="text-gray-600"
        />
        <span className="font-semibold text-gray-900">{sector.name}</span>
        {sector.isActive === false && <Badge variant="neutral">Inativo</Badge>}
      </div>
      <Separator />
      <Figures
        value={sector.value}
        cost={sector.cost}
        result={sector.result}
        unknown={sector.unknownCostValue}
        parts={sector}
      />
    </Card>
  )
}

function GeneralCard({
  total,
  cost,
  result,
  unknown,
  parts,
}: {
  total: number
  cost?: number
  result?: number
  unknown?: number
  parts?: {
    work?: SectorPortion
    material?: SectorPortion
    outsourced?: SectorPortion
  }
}) {
  return (
    <Card className="p-6">
      <div className="flex items-center gap-3 mb-4">
        {/* TODO: Usar FeaturedIcon */}
        <div className="flex items-center justify-center h-10 w-10 rounded-full bg-gray-600">
          <IconLayoutGrid
            aria-hidden
            size={ICON_SIZE.lg}
            stroke={ICON_STROKE.lg}
            className="text-gray-100"
          />
        </div>
        <span className="font-semibold text-gray-900">Geral</span>
      </div>
      <Separator />
      <Figures
        value={total}
        cost={cost}
        result={result}
        unknown={unknown}
        parts={parts}
        strong
      />
    </Card>
  )
}

export function SectorCardsGrid({
  searchParams,
  side,
}: SearchParamsType & {
  // O que vai embaixo do "Geral", na coluna que sobra ao lado dos cartões
  side?: React.ReactNode
}) {
  const filters = periodFiltersOf(searchParams)

  const { data, isLoading } = useQuery({
    queryKey: ['sector-results', filters],
    queryFn: () => getSectorResults(filters),
  })

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array(8)
            .fill(0)
            .map((_, i) => (
              <Card key={i} className="p-6">
                <div className="flex items-center gap-3 mb-4">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <Skeleton className="h-5 w-28" />
                </div>
                <Separator />
                <div className="flex items-center justify-between mt-8">
                  <Skeleton className="h-5 w-16" />
                  <Skeleton className="h-5 w-20" />
                </div>
              </Card>
            ))}
        </div>
        <div>
          <Card className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <Skeleton className="h-10 w-10 rounded-full" />
              <Skeleton className="h-5 w-12" />
            </div>
            <Separator />
            <div className="flex items-center justify-between mt-8">
              <Skeleton className="h-5 w-16" />
              <Skeleton className="h-7 w-24" />
            </div>
          </Card>
        </div>
      </div>
    )
  }

  if (!data) return null

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {/* Quanto das vendas do período está sem custo conhecido (02/01/2027):
          o aviso ocupa a linha inteira, acima dos cartões */}
      <UnknownCostAlert
        value={data.generalUnknownCostValue}
        className="md:col-span-3"
      />
      <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.sectors.map((sector) => (
          <SectorCard key={sector.id} sector={sector} />
        ))}
      </div>
      <div>
        {/* Sozinho, o "Geral" acompanha a rolagem. Com um quadro embaixo, os
            dois ficam parados: juntos podem passar da altura da janela */}
        <div className={side ? 'space-y-4' : 'md:sticky md:top-4'}>
          <GeneralCard
            total={data.generalTotal}
            cost={data.generalCost}
            result={data.generalResult}
            unknown={data.generalUnknownCostValue}
            parts={{
              work: data.generalWork,
              material: data.generalMaterial,
              outsourced: data.generalOutsourced,
            }}
          />
          {side}
        </div>
      </div>
    </div>
  )
}
