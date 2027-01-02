'use client'

// A precificação do patrimônio (Maicol, 24/12/2026). Depois dos custos, o
// bem mostra o que custa por mês e a tabela de precificação dele: a mesma
// linha da Precificação > Máquinas, com custo, tipo de preço, preço
// praticado, margem e status, aberta pela mesma janela. É o mesmo registro:
// mudou num lugar, mudou no outro. O bem de um grupo de equivalentes mostra
// as linhas do grupo, que é onde o preço dele mora.

import { useRef, useState } from 'react'

import { Skeleton } from '@/components/ui/skeleton'
import { CompositionDonut } from '@/components/common/charts/CompositionDonut'
import {
  EditPriceModal,
  type PriceEditHandle,
} from '@/app/(app-sidebar)/precificacao/components/EditPriceModal'
import {
  SUMMARY_CARD,
  SUMMARY_LINE,
  SUMMARY_ROW,
  SUMMARY_TITLE,
} from '@/app/(app-sidebar)/precificacao/components/PriceBoard'
import { PermissionGate } from '@/components/common/PermissionGate'

import { getPricingItemsByIds } from '@/actions/pricing'
import { cn, formatMoney } from '@/lib/utils'

import { useQuery, useQueryClient } from '@tanstack/react-query'

import { PRODUCTION_SLOT_ID } from './AssetForm'

import type { AssetRecord } from '../../types'

const sumOf = (asset: AssetRecord, nature: string) =>
  asset.costs
    .filter((cost) => cost.nature === nature)
    .reduce((sum, cost) => sum + (cost.monthlyCost || 0), 0)

export function AssetAccountSection({
  asset,
  onPriceHandle,
}: {
  asset: AssetRecord
  // O preço alterado nos quadros, para o Salvar da janela gravar junto
  onPriceHandle?: (handle: PriceEditHandle | null) => void
}) {
  const depreciation = asset.monthlyDepreciation
  const fixed = sumOf(asset, 'FIXED')
  const machineVariable = sumOf(asset, 'MACHINE_VARIABLE')
  const setupVariable = sumOf(asset, 'SETUP_VARIABLE')
  const month = (depreciation ?? 0) + fixed + machineVariable + setupVariable
  const queryClient = useQueryClient()
  const grouped = !!asset.groupId

  const setupIds = asset.setups.map((setup) => `setup:${setup.id}`)
  const { data: items = [], isLoading } = useQuery({
    // Só o bem sem configuração precifica aqui: o do grupo, pela linha do
    // grupo
    enabled: grouped && setupIds.length === 0,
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

  // O que cada quadro tem para gravar; a janela do bem junta tudo no
  // Salvar dela
  const [pickedId, setPickedId] = useState<string>()
  const [estimateSlot, setEstimateSlot] = useState<HTMLElement | null>(null)
  const currentId = items.some((item) => item.id === pickedId)
    ? pickedId
    : items[0]?.id
  const handles = useRef(new Map<string, PriceEditHandle>())
  const setters = useRef(
    new Map<string, (handle: PriceEditHandle | null) => void>(),
  )
  const report = () => {
    const pending = Array.from(handles.current.values()).filter(
      (handle) => handle.dirty,
    )
    onPriceHandle?.(
      pending.length
        ? {
            dirty: true,
            save: async () => {
              for (const handle of pending) {
                if (!(await handle.save())) return false
              }
              return true
            },
          }
        : null,
    )
  }
  const handleOf = (id: string) => {
    if (!setters.current.has(id)) {
      setters.current.set(id, (handle) => {
        if (handle) handles.current.set(id, handle)
        else handles.current.delete(id)
        report()
      })
    }
    return setters.current.get(id)!
  }
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['asset-pricing'] })
    queryClient.invalidateQueries({ queryKey: ['asset', asset.id] })
    queryClient.invalidateQueries({ queryKey: ['assets'] })
    queryClient.invalidateQueries({ queryKey: ['pricing-items'] })
  }

  // As partes do custo que têm valor, para o gráfico. As cores são tons do
  // laranja que o resumo de precificação usa para o custo
  const parts = [
    {
      name: 'Depreciação',
      value: depreciation ?? 0,
      color: 'var(--warning-700)',
    },
    { name: 'Custos fixos', value: fixed, color: 'var(--warning-500)' },
    {
      name: 'Variáveis da máquina',
      value: machineVariable,
      color: 'var(--warning-300)',
    },
    {
      name: 'Variáveis das configurações',
      value: setupVariable,
      color: 'var(--warning-200)',
    },
  ].filter((part) => part.value > 0)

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
      <div className="grid grid-cols-1 gap-4 lg:auto-cols-fr lg:grid-flow-col">
        {/* Uma coluna só: a carga de produção embaixo do custo, sem sobrar
            uma linha quase vazia (Maicol, 01/01/2027) */}
        <div className="flex flex-col gap-4">
          <div className={cn(SUMMARY_CARD, 'flex flex-1 flex-col')}>
            <p className={SUMMARY_TITLE}>Custo do mês</p>
            {rows.map(([label, value]) => (
              <div
                key={label}
                className={cn(SUMMARY_ROW, SUMMARY_LINE, 'flex-1')}
              >
                <span className="text-gray-900">{label}</span>
                <span className="font-medium tabular-nums text-gray-800">
                  {value === null ? 'Não calculada' : formatMoney(value)}
                </span>
              </div>
            ))}
            <div className={cn(SUMMARY_ROW, 'flex-1')}>
              <span className="font-semibold text-gray-900">Total do mês</span>
              <span className="font-semibold tabular-nums text-gray-900">
                {formatMoney(month)}
              </span>
            </div>
          </div>
          {/* O volume do bem sem configuração (e a unidade do equipamento
            de acabamento): o formulário do resumo desenha aqui, e o Salvar
            do rodapé grava. Sem nada a mostrar, o quadro some */}
          <div
            className={cn(
              SUMMARY_CARD,
              '[&:has(#asset-production-slot:empty)]:hidden',
            )}
          >
            <p className={SUMMARY_TITLE}>Carga de produção</p>
            <div id={PRODUCTION_SLOT_ID} className="px-4 py-3" />
          </div>
        </div>
        {/* Do que o custo do mês é feito (Maicol, 24/12/2026): o gráfico
            ocupa o espaço ao lado e mostra o peso de cada parte */}
        {month > 0 && (
          <div className={cn(SUMMARY_CARD, 'flex flex-col')}>
            <p className={SUMMARY_TITLE}>Composição do custo</p>
            <CompositionDonut
              parts={parts}
              format={formatMoney}
              className="my-auto px-4 py-4"
            />
          </div>
        )}
        {/* A estimativa do mês da configuração aberta sobe para cá (Maicol,
            24/12/2026): o quadro de precificação desenha neste lugar */}
        <div ref={setEstimateSlot} className="empty:hidden" />
      </div>
      <div>
        {isLoading ? (
          <Skeleton className="h-40 w-full" />
        ) : asset.setups.length > 0 ? (
          // Com configuração produtiva, o preço é de cada uma e se define no
          // R$ dela (Maicol, 02/01/2027): aqui não se repete
          <div className="space-y-1 text-sm text-gray">
            <p>
              O preço de cada configuração é definido no R$ dela, em
              Configurações produtivas.
            </p>
            {grouped && (
              <p>
                Este bem está num grupo de bens equivalentes: o preço é o do
                grupo, e vale para todos os bens dele.
              </p>
            )}
          </div>
        ) : items.length === 0 ? (
          <p className="text-sm text-gray">
            {asset.setups.length === 0
              ? 'Este patrimônio ainda não tem configuração produtiva. O custo por unidade e o preço aparecem depois de cadastrar a primeira.'
              : 'Ainda não há custo calculado para precificar este patrimônio.'}
          </p>
        ) : (
          <div className="space-y-4">
            {/* Uma aba por configuração (Maicol, 24/12/2026): 4 passes e 6
                passes são dois produtos, cada um com o preço dele. É o mesmo
                "Editar precificação" da tela Precificação, desenhado aqui; o
                preço é gravado pelo Salvar do rodapé da janela */}
            {items.length > 1 && (
              <div
                role="tablist"
                aria-label="Configuração a precificar"
                className="flex flex-wrap gap-1 border-b border-gray-200"
              >
                {items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={item.id === currentId}
                    onClick={() => setPickedId(item.id)}
                    className={cn(
                      '-mb-px border-b-2 px-3 py-2 text-sm font-medium',
                      item.id === currentId
                        ? 'border-brand-500 text-brand-700'
                        : 'border-transparent text-gray-600 hover:text-gray-900',
                    )}
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            )}
            {/* Todos os quadros ficam montados, só o da aba aparece: o que
                foi mexido numa aba não se perde ao olhar a outra */}
            {items.map((item) => (
              <div
                key={item.id}
                role="tabpanel"
                className={cn(item.id !== currentId && 'hidden')}
              >
                <PermissionGate
                  permissions={['cost:pricing:edit']}
                  fallback={
                    <p className="text-sm text-gray">
                      {item.price === null
                        ? 'Sem preço.'
                        : `Preço praticado: ${formatMoney(item.price)} por ${item.unit}.`}
                    </p>
                  }
                >
                  <EditPriceModal
                    inline
                    open
                    group="machines"
                    item={item}
                    initialVolume={
                      asset.setups.find(
                        (setup) => `setup:${setup.id}` === item.id,
                      )?.monthlyProductivity
                    }
                    onInlineHandle={handleOf(item.id)}
                    estimateSlot={
                      item.id === currentId ? estimateSlot : undefined
                    }
                    onOpenChange={refresh}
                  />
                </PermissionGate>
              </div>
            ))}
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
    <div className="grid grid-cols-1 items-start gap-4 sm:auto-cols-fr sm:grid-flow-col">
      {asset.processes.length > 0 && (
        <div className={SUMMARY_CARD}>
          <p className={SUMMARY_TITLE}>Processos</p>
          <ul>
            {asset.processes.map((process) => (
              <li
                key={process.id}
                className={cn(SUMMARY_ROW, SUMMARY_LINE, 'last:border-0')}
              >
                {process.name}
                {process.taskType ? (
                  <span className="text-gray">{process.taskType}</span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      )}
      {asset.products.length > 0 && (
        <div className={SUMMARY_CARD}>
          <p className={SUMMARY_TITLE}>Produtos</p>
          <ul>
            {asset.products.map((product) => (
              <li
                key={product.id}
                className={cn(SUMMARY_ROW, SUMMARY_LINE, 'last:border-0')}
              >
                {product.name}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
