'use client'

// As abas Configurações produtivas e Custos da janela do bem (28/10/2026).
// Cada linha edita e exclui: na antiga página do bem só dava para lançar, e
// um rendimento digitado errado não tinha conserto pela tela.

// React
import { InfoHint } from '@/components/common/InfoHint'
import { useState } from 'react'

// UI
import {
  Table,
  TableRow,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
} from '@/components/ui/table'

// Components
import { CostModal } from './CostModal'
import {
  SUMMARY_CARD,
  SUMMARY_TITLE,
} from '@/app/(app-sidebar)/precificacao/components/PriceBoard'
import { SetupModal } from './SetupModal'
import { EditPriceModal } from '@/app/(app-sidebar)/precificacao/components/EditPriceModal'
import { ActionButton } from '@/components/common/ActionButton'
import { PermissionGate } from '@/components/common/PermissionGate'

// Types
import type {
  AssetRecord,
  AssetCostItem,
  AssetSetupItem,
  CostNature,
} from '../../types'

// Actions
import { deleteAssetCost, deleteAssetSetup } from '@/actions/asset'
import { getPricingItemsByIds } from '@/actions/pricing'
import type { PricingItem } from '@/app/(app-sidebar)/precificacao/types'

// Hooks / Store / Consts
import { cn, formatCurrencyToBrl } from '@/lib/utils'
import { useAlertDialog } from '@/store/useAlertDialog'
import { assetUnitFor, assetUnitShort, costNatureObj } from '@/consts/assets'

// Third-party
import { toast } from 'sonner'
import { useQuery, useQueryClient } from '@tanstack/react-query'

// Icons
import {
  IconPencil,
  IconPlus,
  IconTrash,
  IconCurrencyReal,
} from '@tabler/icons-react'

const EDIT = ['cost:base:edit']

// O modo de trabalho do grupo tem o nome da configuração, sem acento nem
// caixa (como o servidor compara)
const modeKey = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')

// Sem valor calculado mostra `-`, nunca R$ 0,00 (design.md §7)
const formatValue = (value: number | null) =>
  value === null ? '-' : formatCurrencyToBrl(value)

const formatDate = (date: string | null) =>
  date ? new Date(`${date}T00:00:00`).toLocaleDateString('pt-BR') : '-'

const num = (value: number) =>
  value.toLocaleString('pt-BR', { maximumFractionDigits: 2 })

// 1,5 min, 45 min, 1 h 30 min: antes saía "00:1.5" com minuto fracionado
const formatTime = (minutes: number) => {
  if (minutes < 60) return `${num(minutes)} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes - hours * 60
  return rest ? `${hours} h ${num(rest)} min` : `${hours} h`
}

// As explicações ficam ao lado do título da seção
export function SetupsHint() {
  return (
    <InfoHint title="Configurações produtivas">
      <p>
        Os modos de trabalho do equipamento, cada um com o seu tempo e o seu
        volume mensal. Exemplo: uma impressora em alta qualidade e em modo
        rápido.
      </p>
      <p>
        O volume mensal previsto do bem é a soma das configurações, e o custo da
        máquina é repartido entre elas pelo tempo de atividade.
      </p>
    </InfoHint>
  )
}

export function CostsHint() {
  return (
    <InfoHint title="Custos do bem">
      <p>
        Os custos próprios do equipamento: manutenção, energia, peças, seguro.
      </p>
      <p>
        Cada custo aponta para uma conta do plano de contas. Assim o comparativo
        da base de custos mostra o previsto e o que foi lançado de verdade.
      </p>
    </InfoHint>
  )
}

function useRefresh(assetId: string) {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['asset-pricing'] }),
      queryClient.invalidateQueries({ queryKey: ['asset', assetId] }),
      queryClient.invalidateQueries({ queryKey: ['assets'] }),
    ])
}

export function SetupsTab({
  asset,
  isInactive,
}: {
  asset: AssetRecord
  isInactive: boolean
}) {
  const alertDialog = useAlertDialog()
  const refresh = useRefresh(asset.id)
  const [editing, setEditing] = useState<AssetSetupItem>()
  const unit = asset.unit ? assetUnitShort[asset.unit] : 'un'

  // O R$ abre a precificação da configuração aqui mesmo (Maicol,
  // 02/01/2027): é o mesmo registro da tela Precificação, sem sair do
  // cadastro. Na máquina de um grupo de equivalentes, o preço é o do modo de
  // trabalho do grupo
  const [pricing, setPricing] = useState<{
    item: PricingItem
    volume: number
  }>()
  const setupIds = asset.setups.map((setup) => `setup:${setup.id}`)
  const { data: priceItems = [] } = useQuery({
    enabled: setupIds.length > 0,
    queryKey: ['asset-pricing', asset.id, 'setups', asset.groupId, setupIds],
    queryFn: async () => {
      const res = await getPricingItemsByIds({
        group: 'machines',
        ids: setupIds,
        prefixes: asset.groupId ? [`groupmode:${asset.groupId}~`] : [],
      })
      return res.success ? res.data : []
    },
  })
  const priceItemOf = (setup: AssetSetupItem) =>
    priceItems.find((item) => item.id === `setup:${setup.id}`) ??
    priceItems.find(
      (item) =>
        item.id.startsWith('groupmode:') &&
        modeKey(item.name.split(' · ').pop() || '') === modeKey(setup.name),
    )

  const remove = (setup: AssetSetupItem) =>
    alertDialog.open({
      title: 'Excluir configuração',
      description: `A configuração "${setup.name}" sai do bem, e o custo da máquina passa a ser repartido entre as outras.`,
      confirmLabel: 'Excluir',
      confirmVariant: 'error',
      onConfirm: async () => {
        const response = await deleteAssetSetup({
          assetId: asset.id,
          setupId: setup.id,
        })
        // Usada em composição, a configuração não sai (P-16)
        if (response.compositions.length) {
          toast.error('A configuração é usada em composições', {
            description: response.compositions
              .map((item) => item.name)
              .join(', '),
          })
          return
        }
        if (!response.success) {
          toast.error(response.message)
          return
        }
        toast.success('Configuração excluída')
        await refresh()
      },
    })

  return (
    <div className="space-y-4">
      {asset.setups.length ? (
        <div className={SUMMARY_CARD}>
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="w-[18%]">Configuração</TableHead>
                <TableHead className="w-[16%]">Tempo por unidade</TableHead>
                <TableHead className="w-[15%] text-right">
                  Volume previsto
                </TableHead>
                <TableHead className="w-[16%] text-right">
                  Tempo em atividade
                </TableHead>
                <TableHead numeric className="w-[10%]">
                  Custo
                </TableHead>
                <TableHead numeric className="w-[12%]">
                  Preço de venda
                </TableHead>
                <TableHead className="w-[13%]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {asset.setups.map((setup) => (
                <TableRow key={setup.id}>
                  <TableCell>
                    <p className="font-medium">{setup.name}</p>
                    <p className="text-sm text-gray">{setup.abbreviation}</p>
                  </TableCell>
                  <TableCell className="text-sm">
                    {/* O bem de locação não tem tempo de operação */}
                    {setup.unit === 'DAY'
                      ? '-'
                      : `${formatTime(setup.timePerUnit)} por ${assetUnitShort[setup.unit]}`}
                  </TableCell>
                  <TableCell className="text-right text-sm">
                    {`${num(setup.monthlyProductivity)} ${assetUnitFor(setup.unit, setup.monthlyProductivity)}/mês`}
                  </TableCell>
                  <TableCell className="text-right text-sm text-gray">
                    {setup.unit === 'DAY'
                      ? '-'
                      : `${Math.round(setup.activityHours)} h/mês`}
                  </TableCell>
                  <TableCell numeric>{formatValue(setup.unitCost)}</TableCell>
                  <TableCell numeric>
                    {formatValue(priceItemOf(setup)?.price ?? setup.salePrice)}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <PermissionGate permissions={['cost:pricing:edit']}>
                        <ActionButton
                          Icon={IconCurrencyReal}
                          tooltip={`Precificar ${setup.name}`}
                          disabled={!priceItemOf(setup)}
                          onClick={() => {
                            const item = priceItemOf(setup)
                            if (item) {
                              setPricing({
                                item,
                                volume: setup.monthlyProductivity,
                              })
                            }
                          }}
                        />
                      </PermissionGate>
                      {!isInactive && (
                        <PermissionGate permissions={EDIT}>
                          <ActionButton
                            Icon={IconPencil}
                            tooltip={`Editar ${setup.name}`}
                            onClick={() => setEditing(setup)}
                          />
                          <ActionButton
                            Icon={IconTrash}
                            variant="errorGhost"
                            tooltip={`Excluir ${setup.name}`}
                            onClick={() => remove(setup)}
                          />
                        </PermissionGate>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <p className="rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray">
          Nenhuma configuração produtiva cadastrada. Sem ela, o bem usa o volume
          mensal previsto da seção Precificação, em {unit}/mês.
        </p>
      )}
      <SetupModal
        asset={asset}
        setup={editing}
        open={!!editing}
        onOpenChange={(open) => !open && setEditing(undefined)}
      />
      <EditPriceModal
        group="machines"
        item={pricing?.item}
        initialVolume={pricing?.volume}
        open={!!pricing}
        onOpenChange={() => {
          setPricing(undefined)
          refresh()
        }}
      />
    </div>
  )
}

export function CostsTab({
  asset,
  isInactive,
}: {
  asset: AssetRecord
  isInactive: boolean
}) {
  const alertDialog = useAlertDialog()
  const refresh = useRefresh(asset.id)
  const [editing, setEditing] = useState<AssetCostItem>()

  // Os grupos do centro de custos, como no desenho original (Figma 03.04;
  // Maicol, 19/12/2026): custos fixos, custos variáveis da máquina e um grupo
  // de custos variáveis para cada configuração produtiva, cada um com o seu
  // "+". O custo de configuração que ficou sem configuração (excluída)
  // aparece num grupo próprio, para não sumir
  const [adding, setAdding] = useState<{
    nature: CostNature
    setupId?: string
  } | null>(null)
  const setupIds = new Set(asset.setups.map((setup) => setup.id))
  const orphans = asset.costs.filter(
    (cost) =>
      cost.nature === 'SETUP_VARIABLE' &&
      !(cost.setupId && setupIds.has(cost.setupId)),
  )
  const costGroups: {
    key: string
    title: string
    nature: CostNature
    setupId?: string
    costs: AssetCostItem[]
  }[] = [
    {
      key: 'FIXED',
      title: costNatureObj.FIXED,
      nature: 'FIXED',
      costs: asset.costs.filter((cost) => cost.nature === 'FIXED'),
    },
    {
      key: 'MACHINE_VARIABLE',
      title: costNatureObj.MACHINE_VARIABLE,
      nature: 'MACHINE_VARIABLE',
      costs: asset.costs.filter((cost) => cost.nature === 'MACHINE_VARIABLE'),
    },
    ...asset.setups.map((setup) => ({
      key: setup.id,
      title: `Custos variáveis — ${setup.name}`,
      nature: 'SETUP_VARIABLE' as const,
      setupId: setup.id,
      costs: asset.costs.filter(
        (cost) => cost.nature === 'SETUP_VARIABLE' && cost.setupId === setup.id,
      ),
    })),
    ...(orphans.length
      ? [
          {
            key: 'SETUP_VARIABLE',
            title: costNatureObj.SETUP_VARIABLE,
            nature: 'SETUP_VARIABLE' as const,
            costs: orphans,
          },
        ]
      : []),
  ]

  const remove = (cost: AssetCostItem) =>
    alertDialog.open({
      title: 'Excluir custo',
      description: `O custo "${cost.name}" sai do bem e do custo do setor.`,
      confirmLabel: 'Excluir',
      confirmVariant: 'error',
      onConfirm: async () => {
        const response = await deleteAssetCost({
          assetId: asset.id,
          costId: cost.id,
        })
        if (!response.success) {
          toast.error(response.message)
          return
        }
        toast.success('Custo excluído')
        await refresh()
      },
    })

  return (
    <div className="space-y-4">
      {costGroups.map(({ key, title, nature, setupId, costs }) => (
        <div key={key} className={SUMMARY_CARD}>
          {/* O mesmo quadro do resumo de precificação: o título na faixa, com
              o "+" do grupo, e os custos embaixo */}
          <div
            className={cn(
              SUMMARY_TITLE,
              'flex min-h-11 items-center justify-between gap-3 py-1 pl-6',
            )}
          >
            <p>{title}</p>
            {!isInactive && (
              <PermissionGate permissions={EDIT}>
                <ActionButton
                  Icon={IconPlus}
                  tooltip={`Novo custo: ${title}`}
                  onClick={() => setAdding({ nature, setupId })}
                />
              </PermissionGate>
            )}
          </div>
          {costs.length ? (
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="w-[24%]">Custo</TableHead>
                  <TableHead className="w-[20%]">Regra</TableHead>
                  <TableHead className="w-[18%]">Plano de contas</TableHead>
                  <TableHead className="w-[17%] whitespace-nowrap">
                    Última ocorrência
                  </TableHead>
                  <TableHead className="w-[12%] text-right">Por mês</TableHead>
                  <TableHead className="w-[9%]" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {costs.map((cost) => (
                  <TableRow key={cost.id}>
                    <TableCell className="font-medium">{cost.name}</TableCell>
                    <TableCell className="text-sm text-gray">
                      {formatCurrencyToBrl(cost.unitCost)} a cada{' '}
                      {num(cost.yieldAmount)}{' '}
                      {cost.yieldUnit === 'MONTH'
                        ? cost.yieldAmount === 1
                          ? 'mês'
                          : 'meses'
                        : asset.unit
                          ? assetUnitShort[asset.unit]
                          : 'unidades'}
                    </TableCell>
                    <TableCell className="text-sm text-gray">
                      {cost.chartAccount || '-'}
                    </TableCell>
                    <TableCell className="text-sm text-gray">
                      {formatDate(cost.lastOccurrence)}
                    </TableCell>
                    <TableCell numeric>
                      {formatCurrencyToBrl(cost.monthlyCost)}
                    </TableCell>
                    <TableCell>
                      {!isInactive && (
                        <PermissionGate permissions={EDIT}>
                          <div className="flex justify-end gap-1">
                            <ActionButton
                              Icon={IconPencil}
                              tooltip={`Editar ${cost.name}`}
                              onClick={() => setEditing(cost)}
                            />
                            <ActionButton
                              Icon={IconTrash}
                              variant="errorGhost"
                              tooltip={`Excluir ${cost.name}`}
                              onClick={() => remove(cost)}
                            />
                          </div>
                        </PermissionGate>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="px-6 py-3 text-sm text-gray">Nenhum custo lançado.</p>
          )}
        </div>
      ))}
      <CostModal
        asset={asset}
        cost={editing}
        initial={adding ?? undefined}
        open={!!editing || !!adding}
        onOpenChange={(open) => {
          if (open) return
          setEditing(undefined)
          setAdding(null)
        }}
      />
    </div>
  )
}
