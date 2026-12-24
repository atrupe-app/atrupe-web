'use client'

// A precificação do patrimônio (Maicol, 24/12/2026). Depois dos custos, o
// bem mostra o que custa por mês e a tabela de precificação dele: a mesma
// linha da Precificação > Máquinas, com custo, tipo de preço, preço
// praticado, margem e status, aberta pela mesma janela. É o mesmo registro:
// mudou num lugar, mudou no outro. O bem de um grupo de equivalentes mostra
// as linhas do grupo, que é onde o preço dele mora.

import { useState } from 'react'

import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { ActionButton } from '@/components/common/ActionButton'
import { PermissionGate } from '@/components/common/PermissionGate'
import { EditPriceModal } from '@/app/(app-sidebar)/precificacao/components/EditPriceModal'

import { getPricingItemsByIds } from '@/actions/pricing'
import { priceRuleObj, pricingStatusObj } from '@/consts/pricing'
import { cn, formatCurrencyToBrl, formatMoney } from '@/lib/utils'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { IconCurrencyReal } from '@tabler/icons-react'

import type { AssetRecord } from '../../types'
import type { PricingItem } from '@/app/(app-sidebar)/precificacao/types'

const sumOf = (asset: AssetRecord, nature: string) =>
  asset.costs
    .filter((cost) => cost.nature === nature)
    .reduce((sum, cost) => sum + (cost.monthlyCost || 0), 0)

const formatValue = (value: number | null) =>
  value === null ? '-' : formatCurrencyToBrl(value)
// Margem em % com uma casa, como a API manda
const formatMargin = (margin: number | null) =>
  margin === null ? '-' : `${margin.toFixed(1).replace('.', ',')}%`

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
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="text-left text-gray-600">
                  <th className="pb-1.5 font-medium">Item</th>
                  <th className="pb-1.5 font-medium">Unidade</th>
                  <th className="pb-1.5 text-right font-medium">Custo atual</th>
                  <th className="pb-1.5 pl-4 font-medium">Tipo de preço</th>
                  <th className="pb-1.5 text-right font-medium">
                    Preço praticado
                  </th>
                  <th className="pb-1.5 text-right font-medium">
                    Margem atual
                  </th>
                  <th className="pb-1.5 pl-4 font-medium">Status</th>
                  <th className="w-10 pb-1.5" />
                </tr>
              </thead>
              <tbody className="text-gray-800">
                {items.map((item) => (
                  <tr key={item.id} className="border-t border-gray-100">
                    <td className="py-1.5 font-medium">{item.name}</td>
                    <td className="py-1.5">{item.unit || '-'}</td>
                    <td className="py-1.5 text-right tabular-nums">
                      {formatValue(item.cost)}
                    </td>
                    <td className="py-1.5 pl-4">
                      <Badge variant={priceRuleObj[item.rule].variant}>
                        {priceRuleObj[item.rule].text}
                      </Badge>
                    </td>
                    <td className="py-1.5 text-right font-medium tabular-nums">
                      {formatValue(item.price)}
                    </td>
                    <td
                      className={cn(
                        'py-1.5 text-right tabular-nums',
                        item.margin !== null &&
                          item.margin < 0 &&
                          'text-error-700',
                      )}
                    >
                      {formatMargin(item.margin)}
                    </td>
                    <td className="py-1.5 pl-4">
                      <Badge
                        status
                        variant={pricingStatusObj[item.status]?.variant}
                      >
                        {pricingStatusObj[item.status]?.text || '-'}
                      </Badge>
                    </td>
                    <td className="py-1 text-right">
                      <PermissionGate permissions={['cost:pricing:edit']}>
                        <ActionButton
                          Icon={IconCurrencyReal}
                          tooltip={`Precificar ${item.name}`}
                          onClick={() => setPricing(item)}
                        />
                      </PermissionGate>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
