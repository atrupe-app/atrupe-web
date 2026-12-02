'use client'

// As etapas do item aberto, uma linha por etapa, como no legado (rodada de
// 24/11/2026, item 5): o processo na cor do setor, a medida e os campos
// usados naquela venda e o valor da etapa. O acabamento fica aninhado sob a
// etapa de que é acabamento. Vem do mesmo relatório da composição completa
// (getSaleComposition, sem custo); o valor reparte o preço do item pelo peso
// de cada etapa no preço sugerido.

import { useQuery } from '@tanstack/react-query'

import { Skeleton } from '@/components/ui/skeleton'
import { PermissionGate } from '@/components/common/PermissionGate'
import { SectorBadge } from '@/components/common/SectorBadge'

import { getSaleComposition } from '@/actions/assembly'
import { cn, formatCurrencyToBrl } from '@/lib/utils'

import type { ReportTarget } from './CompositionReport'

const num = (value: number) =>
  value.toLocaleString('pt-BR', { maximumFractionDigits: 3 })

type Props = {
  target: ReportTarget
  // O preço das etapas: o valor do item sem as linhas acrescentadas
  price: number
}

export function ItemStageLines({ target, price }: Props) {
  const { data, isLoading } = useQuery({
    enabled: !!target.productId,
    queryKey: [
      'sale-composition',
      target.id,
      target.quantity,
      target.width,
      target.height,
      target.variation,
      target.composition,
    ],
    queryFn: () =>
      getSaleComposition({
        productId: target.productId!,
        variationId: target.variationId ?? null,
        measure: {
          quantity: target.quantity,
          width: target.width || 0,
          height: target.height || 0,
        },
        extras: target.composition?.extras,
        times: target.composition?.times,
        notes: target.composition?.notes,
        choices: target.composition?.choices,
        optionals: target.composition?.optionals,
        lists: target.composition?.lists,
      }),
  })

  if (!target.productId) return null

  if (isLoading) {
    return (
      <div className="space-y-2 rounded-lg border border-gray-200 bg-white p-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-6 w-full" />
        ))}
      </div>
    )
  }

  const blocks = data?.data?.blocks ?? []
  if (!blocks.length) return null

  const totalWeight = blocks.reduce((sum, block) => sum + (block.sale || 0), 0)

  return (
    <ul
      aria-label="Etapas do item"
      className="divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white"
    >
      {blocks.map((block, index) => {
        const finishing = block.role === 'FINISHING'
        const { quantity, width, height } = block.measure
        const chips = [
          `${num(quantity)} un`,
          width && height ? `${num(width)} × ${num(height)} m` : null,
          width && height ? `${num(width * height * quantity)} m²` : null,
          block.extra,
        ].filter(Boolean) as string[]
        const value =
          totalWeight > 0
            ? Math.round((price * (block.sale || 0)) / totalWeight)
            : null

        return (
          <li
            key={block.id}
            // As etapas chegam na ordem da produção, 30 ms uma depois da
            // outra: a sequência se lê no próprio movimento
            style={{ animationDelay: `${index * 30}ms` }}
            className={cn(
              'flex animate-reveal flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2 text-sm',
              // O acabamento, aninhado sob a etapa de que é acabamento
              finishing && 'pl-9',
            )}
          >
            {finishing && (
              <span aria-hidden className="-ml-5 text-gray-400">
                ↳
              </span>
            )}
            <SectorBadge name={block.sector}>{block.sector}</SectorBadge>
            <span className="font-medium text-gray-800">{block.name}</span>
            {chips.map((chip) => (
              <span
                key={chip}
                className="rounded-sm bg-gray-100 px-1.5 py-0.5 text-xs text-gray-700 tabular-nums"
              >
                {chip}
              </span>
            ))}
            {value !== null && (
              <PermissionGate permissions={['values:values:view']}>
                <span className="ml-auto font-medium tabular-nums text-gray-800">
                  {formatCurrencyToBrl(value)}
                </span>
              </PermissionGate>
            )}
          </li>
        )
      })}
    </ul>
  )
}
