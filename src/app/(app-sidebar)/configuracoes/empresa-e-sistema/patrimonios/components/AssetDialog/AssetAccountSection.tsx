'use client'

// A precificação do patrimônio (Maicol, 24/12/2026). Depois dos custos, o
// bem mostra o que custa por mês e a tabela de precificação dele: a mesma
// linha da Precificação > Máquinas, com custo, tipo de preço, preço
// praticado, margem e status, aberta pela mesma janela. É o mesmo registro:
// mudou num lugar, mudou no outro. O bem de um grupo de equivalentes mostra
// as linhas do grupo, que é onde o preço dele mora.

import { useState } from 'react'

import { Skeleton } from '@/components/ui/skeleton'
import { EditPriceModal } from '@/app/(app-sidebar)/precificacao/components/EditPriceModal'
import { PricingTable } from '@/app/(app-sidebar)/precificacao/components/PricingTable'

import { getPricingItemsByIds } from '@/actions/pricing'
import { formatMoney } from '@/lib/utils'

import { useQuery, useQueryClient } from '@tanstack/react-query'

import type { AssetRecord } from '../../types'
import type { PricingItem } from '@/app/(app-sidebar)/precificacao/types'

const sumOf = (asset: AssetRecord, nature: string) =>
  asset.costs
    .filter((cost) => cost.nature === nature)
    .reduce((sum, cost) => sum + (cost.monthlyCost || 0), 0)

export function AssetAccountSection({ asset }: { asset: AssetRecord }) {
  const depreciation = asset.monthlyDepreciation
  const fixed = sumOf(asset, 'FIXED')
  const machineVariable = sumOf(asset, 'MACHINE_VARIABLE')
  const setupVariable = sumOf(asset, 'SETUP_VARIABLE')
  const month = (depreciation ?? 0) + fixed + machineVariable + setupVariable
  const queryClient = useQueryClient()
  const [pricing, setPricing] = useState<PricingItem>()
  const grouped = !!asset.groupId

  const setupIds = asset.setups.map((setup) => `setup:${setup.id}`)
  const { data: items = [], isLoading } = useQuery({
    enabled: grouped || setupIds.length > 0,
    queryKey: ['asset-pricing', asset.id, asset.groupId, setupIds],
    queryFn: async () => {
      const res = await getPricingItemsByIds({
        group: 'machines',
        ids: grouped ? [`group:${asset.groupId}`] : setupIds,
        prefixes: grouped ? [`groupmode:${asset.groupId}~`] : [],
      })
      return res.success ? res.data : []
    },
  })

  const rows: [string, number | null][] = [
    ['Depreciação', depreciation],
    ['Custos fixos', fixed],
    ['Custos variáveis da máquina', machineVariable],
    ['Custos variáveis das configurações', setupVariable],
  ]

  return (
    <div className="space-y-6">
      <div className="max-w-[420px]">
        <p className="mb-2 text-sm font-medium text-gray-800">Custo por mês</p>
        <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 text-sm text-gray-700">
          {rows.map(([label, value]) => (
            <div key={label} className="contents">
              <dt>{label}</dt>
              <dd className="text-right tabular-nums">
                {value === null ? 'Não calculada' : formatMoney(value)}
              </dd>
            </div>
          ))}
          <dt className="border-t border-gray-200 pt-1.5 font-semibold text-gray-900">
            Total do mês
          </dt>
          <dd className="border-t border-gray-200 pt-1.5 text-right font-semibold tabular-nums text-gray-900">
            {formatMoney(month)}
          </dd>
        </dl>
      </div>
      <div>
        <p className="mb-2 text-sm font-medium text-gray-800">
          Tabela de precificação
        </p>
        {isLoading ? (
          <Skeleton className="h-16 w-full" />
        ) : items.length === 0 ? (
          <p className="text-sm text-gray">
            {asset.setups.length === 0
              ? 'Este patrimônio ainda não tem configuração produtiva. O custo por unidade e o preço aparecem depois de cadastrar a primeira.'
              : 'Ainda não há custo calculado para precificar este patrimônio.'}
          </p>
        ) : (
          // A tabela padrão de precificação, a mesma da tela Precificação
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <PricingTable group="machines" items={items} onPrice={setPricing} />
          </div>
        )}
        {items.length > 0 && (
          <p className="mt-2 text-sm text-gray">
            {grouped
              ? 'Este bem está num grupo de bens equivalentes: o preço é o do grupo, e vale para todos os bens dele. É o mesmo da Precificação.'
              : 'O preço é o mesmo da Precificação: alterado aqui, muda lá também.'}
          </p>
        )}
      </div>
      <EditPriceModal
        group="machines"
        item={pricing}
        open={!!pricing}
        onOpenChange={() => {
          setPricing(undefined)
          queryClient.invalidateQueries({ queryKey: ['asset-pricing'] })
          queryClient.invalidateQueries({ queryKey: ['asset', asset.id] })
          queryClient.invalidateQueries({ queryKey: ['assets'] })
          queryClient.invalidateQueries({ queryKey: ['pricing-items'] })
        }}
      />
    </div>
  )
}

// Onde o patrimônio é usado (Figma 03.04, "Utilização em serviços"): os
// processos e os produtos que têm este bem na composição
export function AssetUsageSection({ asset }: { asset: AssetRecord }) {
  if (asset.processes.length + asset.products.length === 0) {
    return (
      <p className="text-sm text-gray">Ainda não é usado em composições.</p>
    )
  }
  return (
    <div className="grid gap-4 text-sm sm:grid-cols-2">
      {asset.processes.length > 0 && (
        <div>
          <p className="mb-1.5 font-medium text-gray-800">Processos</p>
          <ul className="space-y-1 text-gray-700">
            {asset.processes.map((process) => (
              <li key={process.id}>
                {process.name}
                {process.taskType ? (
                  <span className="text-gray"> · {process.taskType}</span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      )}
      {asset.products.length > 0 && (
        <div>
          <p className="mb-1.5 font-medium text-gray-800">Produtos</p>
          <ul className="space-y-1 text-gray-700">
            {asset.products.map((product) => (
              <li key={product.id}>{product.name}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
