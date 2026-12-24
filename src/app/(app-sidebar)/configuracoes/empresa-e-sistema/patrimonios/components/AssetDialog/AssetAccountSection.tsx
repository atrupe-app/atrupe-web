'use client'

// A conta do patrimônio num lugar só (Maicol, 19/12/2026): no legado o
// cadastro criava a composição de custos, mas não havia onde olhar e dizer
// "esse custo vem daqui". Aqui o administrador vê o que a máquina custa por
// mês (depreciação, custos fixos e custos variáveis) e o custo por unidade
// de cada configuração produtiva, com o volume e o preço. São os números que
// o sistema já calcula: nada é calculado nesta tela.

// O preço de cada configuração é editado aqui também (Maicol, 23/12/2026):
// é o mesmo registro da Precificação > Máquinas, aberto pela mesma janela.
// Mudou num lugar, mudou no outro.

import { useState } from 'react'
import Link from 'next/link'

import { ActionButton } from '@/components/common/ActionButton'
import { PermissionGate } from '@/components/common/PermissionGate'
import { EditPriceModal } from '@/app/(app-sidebar)/precificacao/components/EditPriceModal'

import { getPricingItem } from '@/actions/pricing'
import { assetUnitShort } from '@/consts/assets'
import { formatMoney } from '@/lib/utils'

import { toast } from 'sonner'
import { useQueryClient } from '@tanstack/react-query'
import { IconPencil } from '@tabler/icons-react'

import type { AssetRecord } from '../../types'
import type { PricingItem } from '@/app/(app-sidebar)/precificacao/types'

const sumOf = (asset: AssetRecord, nature: string, setupId?: string) =>
  asset.costs
    .filter(
      (cost) =>
        cost.nature === nature && (!setupId || cost.setupId === setupId),
    )
    .reduce((sum, cost) => sum + (cost.monthlyCost || 0), 0)

export function AssetAccountSection({ asset }: { asset: AssetRecord }) {
  const depreciation = asset.monthlyDepreciation
  const fixed = sumOf(asset, 'FIXED')
  const machineVariable = sumOf(asset, 'MACHINE_VARIABLE')
  const setupVariable = sumOf(asset, 'SETUP_VARIABLE')
  const month = (depreciation ?? 0) + fixed + machineVariable + setupVariable
  const queryClient = useQueryClient()
  const [pricing, setPricing] = useState<PricingItem>()
  const [loadingId, setLoadingId] = useState<string>()
  // O bem de um grupo de equivalentes tem o preço do grupo, na Precificação
  const grouped = !!asset.groupId

  const openPrice = async (setupId: string) => {
    setLoadingId(setupId)
    const response = await getPricingItem({
      group: 'machines',
      id: `setup:${setupId}`,
    })
    setLoadingId(undefined)
    if (!response.success || !response.data) {
      return toast.error(
        'Não foi possível abrir o preço desta configuração. Tente pela Precificação, em Máquinas.',
      )
    }
    setPricing(response.data)
  }
  const rows: [string, number | null][] = [
    ['Depreciação', depreciation],
    ['Custos fixos', fixed],
    ['Custos variáveis da máquina', machineVariable],
    ['Custos variáveis das configurações', setupVariable],
  ]

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(260px,1fr)_2fr]">
      <div>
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
          Custo por unidade
        </p>
        {asset.setups.length === 0 ? (
          <p className="text-sm text-gray">
            {asset.detailed
              ? 'Este patrimônio ainda não tem configuração produtiva. O custo por unidade aparece depois de cadastrar a primeira.'
              : 'Este patrimônio não produz: a depreciação entra no custo do setor.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="text-left text-gray-600">
                  <th className="pb-1.5 font-medium">Configuração</th>
                  <th className="pb-1.5 text-right font-medium">
                    Volume por mês
                  </th>
                  <th className="pb-1.5 text-right font-medium">
                    Variável por unidade
                  </th>
                  <th className="pb-1.5 text-right font-medium">
                    Custo por unidade
                  </th>
                  <th className="pb-1.5 text-right font-medium">
                    Preço de venda
                  </th>
                  {!grouped && <th className="w-10 pb-1.5" />}
                </tr>
              </thead>
              <tbody className="text-gray-800">
                {asset.setups.map((setup) => {
                  const unit = assetUnitShort[setup.unit]
                  const variable =
                    setup.monthlyProductivity > 0
                      ? sumOf(asset, 'SETUP_VARIABLE', setup.id) /
                        setup.monthlyProductivity
                      : null
                  return (
                    <tr key={setup.id} className="border-t border-gray-100">
                      <td className="py-1.5">{setup.name}</td>
                      <td className="py-1.5 text-right tabular-nums">
                        {`${setup.monthlyProductivity.toLocaleString('pt-BR')} ${unit}`}
                      </td>
                      <td className="py-1.5 text-right tabular-nums">
                        {variable === null ? '-' : formatMoney(variable)}
                      </td>
                      <td className="py-1.5 text-right font-medium tabular-nums">
                        {setup.unitCost === null
                          ? '-'
                          : `${formatMoney(setup.unitCost)} / ${unit}`}
                      </td>
                      <td className="py-1.5 text-right tabular-nums">
                        {setup.salePrice === null
                          ? 'Sem preço'
                          : `${formatMoney(setup.salePrice)} / ${unit}`}
                      </td>
                      {!grouped && (
                        <td className="py-1 text-right">
                          <PermissionGate permissions={['cost:pricing:edit']}>
                            <ActionButton
                              Icon={IconPencil}
                              tooltip={`Editar o preço de ${setup.name}`}
                              disabled={loadingId === setup.id}
                              onClick={() => openPrice(setup.id)}
                            />
                          </PermissionGate>
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        {asset.setups.length > 0 && (
          <p className="mt-2 text-sm text-gray">
            {grouped ? (
              <>
                Este bem está num grupo de bens equivalentes: o preço é o do
                grupo e é editado em{' '}
                <Link
                  href="/precificacao/maquinas"
                  className="font-medium text-brand-700 hover:underline"
                >
                  Precificação
                </Link>
                .
              </>
            ) : (
              'O preço é o mesmo da Precificação: alterado aqui, muda lá também.'
            )}
          </p>
        )}
      </div>
      <EditPriceModal
        group="machines"
        item={pricing}
        open={!!pricing}
        onOpenChange={() => {
          setPricing(undefined)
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
