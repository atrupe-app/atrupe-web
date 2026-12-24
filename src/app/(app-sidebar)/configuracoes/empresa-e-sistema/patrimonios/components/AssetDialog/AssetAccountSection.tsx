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
import { PermissionGate } from '@/components/common/PermissionGate'

import { getPricingItemsByIds } from '@/actions/pricing'
import { cn, formatMoney } from '@/lib/utils'

import { useQuery, useQueryClient } from '@tanstack/react-query'

import { assetUnitShort } from '@/consts/assets'
import { PRODUCTION_SLOT_ID } from './AssetForm'

import type { AssetRecord } from '../../types'

const CARD_TITLE =
  'border-b border-gray-200 bg-white px-4 py-3 text-center text-sm font-medium text-gray-700'
const CARD_ROW = 'flex items-center justify-between gap-3 px-4 py-2.5 text-sm'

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
  const [pickedId, setPickedId] = useState<string>()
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

  const current = items.find((item) => item.id === pickedId) ?? items[0]
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['asset-pricing'] })
    queryClient.invalidateQueries({ queryKey: ['asset', asset.id] })
    queryClient.invalidateQueries({ queryKey: ['assets'] })
    queryClient.invalidateQueries({ queryKey: ['pricing-items'] })
  }

  const rows: [string, number | null][] = [
    ['Depreciação', depreciation],
    ['Custos fixos', fixed],
    ['Custos variáveis da máquina', machineVariable],
    ['Custos variáveis das configurações', setupVariable],
  ]

  return (
    <div className="space-y-6">
      {/* Os dois quadros de cima contam de onde o custo vem (Maicol,
          24/12/2026): o que o bem custa por mês e a carga de produção que
          divide esse custo. No mesmo desenho do resumo de precificação */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="overflow-hidden rounded-lg border border-gray-200">
          <p className={CARD_TITLE}>Custo do mês</p>
          {rows.map(([label, value]) => (
            <div
              key={label}
              className={cn(CARD_ROW, 'border-b border-gray-100')}
            >
              <span className="text-gray-900">{label}</span>
              <span className="font-medium tabular-nums text-gray-800">
                {value === null ? 'Não calculada' : formatMoney(value)}
              </span>
            </div>
          ))}
          <div className={CARD_ROW}>
            <span className="font-semibold text-gray-900">Total do mês</span>
            <span className="font-semibold tabular-nums text-gray-900">
              {formatMoney(month)}
            </span>
          </div>
        </div>
        <div className="overflow-hidden rounded-lg border border-gray-200">
          <p className={CARD_TITLE}>Carga de produção</p>
          {/* O volume mensal: o formulário do resumo desenha aqui, e ele é
              gravado pelo Salvar do rodapé */}
          <div id={PRODUCTION_SLOT_ID} className="px-4 py-3 empty:hidden" />
          {asset.setups.map((setup) => (
            <div
              key={setup.id}
              className={cn(CARD_ROW, 'border-t border-gray-100')}
            >
              <span className="text-gray-900">
                Custo por {assetUnitShort[setup.unit]}
                {asset.setups.length > 1 ? ` · ${setup.name}` : ''}
              </span>
              <span className="font-medium tabular-nums text-gray-800">
                {setup.unitCost === null ? '-' : formatMoney(setup.unitCost)}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-2 text-sm font-medium text-gray-800">Precificação</p>
        {isLoading ? (
          <Skeleton className="h-40 w-full" />
        ) : !current ? (
          <p className="text-sm text-gray">
            {asset.setups.length === 0
              ? 'Este patrimônio ainda não tem configuração produtiva. O custo por unidade e o preço aparecem depois de cadastrar a primeira.'
              : 'Ainda não há custo calculado para precificar este patrimônio.'}
          </p>
        ) : (
          <div className="space-y-3">
            {/* Uma configuração por vez: o quadro é o mesmo "Editar
                precificação" da tela Precificação, desenhado aqui dentro */}
            {items.length > 1 && (
              <div
                role="tablist"
                aria-label="Configuração a precificar"
                className="flex flex-wrap gap-2"
              >
                {items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={item.id === current.id}
                    onClick={() => setPickedId(item.id)}
                    className={cn(
                      'rounded-md border px-3 py-1 text-sm',
                      item.id === current.id
                        ? 'border-brand-500 bg-brand-50 text-brand-700'
                        : 'border-gray-200 text-gray-700 hover:border-gray-300',
                    )}
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            )}
            <PermissionGate
              permissions={['cost:pricing:edit']}
              fallback={
                <p className="text-sm text-gray">
                  {current.price === null
                    ? 'Sem preço.'
                    : `Preço praticado: ${formatMoney(current.price)} por ${current.unit}.`}
                </p>
              }
            >
              <EditPriceModal
                inline
                open
                key={current.id}
                group="machines"
                item={current}
                initialVolume={
                  asset.setups.find(
                    (setup) => `setup:${setup.id}` === current.id,
                  )?.monthlyProductivity
                }
                onOpenChange={refresh}
              />
            </PermissionGate>
            <p className="text-sm text-gray">
              {grouped
                ? 'Este bem está num grupo de bens equivalentes: o preço é o do grupo, e vale para todos os bens dele. É o mesmo da Precificação.'
                : 'O preço é o mesmo da Precificação: alterado aqui, muda lá também.'}
            </p>
          </div>
        )}
      </div>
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
