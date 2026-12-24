'use client'

// A precificação do patrimônio (Maicol, 24/12/2026). Depois dos custos, o
// bem mostra o que custa por mês e a tabela de precificação dele: a mesma
// linha da Precificação > Máquinas, com custo, tipo de preço, preço
// praticado, margem e status, aberta pela mesma janela. É o mesmo registro:
// mudou num lugar, mudou no outro. O bem de um grupo de equivalentes mostra
// as linhas do grupo, que é onde o preço dele mora.

import { useRef, useState } from 'react'

import { Skeleton } from '@/components/ui/skeleton'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import {
  EditPriceModal,
  type PriceEditHandle,
} from '@/app/(app-sidebar)/precificacao/components/EditPriceModal'
import { PermissionGate } from '@/components/common/PermissionGate'

import { getPricingItemsByIds } from '@/actions/pricing'
import { cn, formatMoney } from '@/lib/utils'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Cell, Pie, PieChart } from 'recharts'

import { PRODUCTION_SLOT_ID } from './AssetForm'

import type { AssetRecord } from '../../types'

const COST_CHART = {} satisfies ChartConfig

const CARD_TITLE =
  'border-b border-gray-200 bg-white px-4 py-3 text-center text-sm font-medium text-gray-700'
const CARD_ROW = 'flex items-center justify-between gap-3 px-4 py-2.5 text-sm'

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
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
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
        {/* Do que o custo do mês é feito (Maicol, 24/12/2026): o gráfico
            ocupa o espaço ao lado e mostra o peso de cada parte */}
        {month > 0 && (
          <div className="overflow-hidden rounded-lg border border-gray-200">
            <p className={CARD_TITLE}>Composição do custo</p>
            <div className="flex flex-col items-center gap-3 px-4 py-4">
              <ChartContainer
                config={COST_CHART}
                className="h-[130px] w-[130px] shrink-0"
              >
                <PieChart>
                  <ChartTooltip
                    cursor={false}
                    content={
                      <ChartTooltipContent
                        hideLabel
                        formatter={(value, name) =>
                          `${name}: ${formatMoney(Number(value))}`
                        }
                      />
                    }
                  />
                  <Pie
                    data={parts}
                    cx="50%"
                    cy="50%"
                    innerRadius={38}
                    outerRadius={62}
                    paddingAngle={parts.length > 1 ? 2 : 0}
                    dataKey="value"
                    nameKey="name"
                  >
                    {parts.map((part) => (
                      <Cell key={part.name} fill={part.color} stroke="none" />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>
              <ul className="space-y-2 text-sm">
                {parts.map((part) => (
                  <li key={part.name} className="flex items-center gap-2">
                    <span
                      aria-hidden
                      className="h-3 w-3 shrink-0 rounded-sm"
                      style={{ backgroundColor: part.color }}
                    />
                    <span className="text-gray-700">{part.name}</span>
                    <span className="font-medium tabular-nums text-gray-900">
                      {`${((part.value / month) * 100).toFixed(1).replace('.', ',')}%`}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
        {/* A estimativa do mês da configuração aberta sobe para cá (Maicol,
            24/12/2026): o quadro de precificação desenha neste lugar */}
        <div ref={setEstimateSlot} className="empty:hidden" />
        {/* O volume do bem sem configuração (e a unidade do equipamento
            de acabamento): o formulário do resumo desenha aqui, e o Salvar
            do rodapé grava. Sem nada a mostrar, o quadro some */}
        <div className="overflow-hidden rounded-lg border border-gray-200 [&:has(#asset-production-slot:empty)]:hidden">
          <p className={CARD_TITLE}>Carga de produção</p>
          <div id={PRODUCTION_SLOT_ID} className="px-4 py-3" />
        </div>
      </div>
      <div>
        <p className="mb-2 text-sm font-medium text-gray-800">Precificação</p>
        {isLoading ? (
          <Skeleton className="h-40 w-full" />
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
