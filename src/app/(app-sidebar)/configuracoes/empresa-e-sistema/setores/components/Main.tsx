'use client'

// React
import { useState } from 'react'

// Components
import { InfoHint } from '@/components/common/InfoHint'
import { EditItemDialog } from './Actions/Edit'
import { ProductionSectorsNotice } from '@/app/(app-sidebar)/dashboard/components/ProductionSectorsSetup'
import { ActivateSectorDialog, type BaseProduct } from './SectorActivation'
import {
  InactivateSectorDialog,
  type InactivationChoice,
  type InactivationImpact,
} from './SectorInactivation'
import { Topbar } from '@/components/common/Topbar'
import { ActionButton } from '@/components/common/ActionButton'
import { TableSkeletonRows } from '@/components/common/TableSkeleton'
import { ListDataTotalEmpty } from '@/components/common/TableEmptyState'
import { PermissionGate } from '@/components/common/PermissionGate'
import { PaperLibraryDialog } from '@/app/(app-sidebar)/cadastros/papeis/components/PaperLibraryDialog'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { FEATURES } from '@/consts/features'

// UI
import {
  Table,
  TableRow,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
} from '@/components/ui/table'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { Card, CardContent } from '@/components/ui/card'
import { TooltipProvider } from '@/components/ui/tooltip'
import { SectorIcon } from '@/components/common/SectorIcon'

// Types
import type { ListSectorDataType } from '@/types/settings/sector'
import type { SearchParamsType } from '@/types/coreTypes'

// Icons
import {
  IconChevronDown,
  IconChevronUp,
  IconPencil,
  IconPlus,
  IconSettingsOff,
} from '@tabler/icons-react'

// Actions
import {
  createItemNew,
  getDataOld,
  getItem,
  updateItemNew,
} from '@/actions/_cruds'

// Third-party
import { useQuery, useQueryClient } from '@tanstack/react-query'

// Hooks
import { usePlanErrorToast } from '@/hooks/usePlanErrorToast'

interface Props extends SearchParamsType {}

export function Main({ searchParams }: Props) {
  const [openDialog, setOpenDialog] = useState('')
  const [rowData, setRowData] = useState<ListSectorDataType>()
  const [isSwitching, setIsSwitching] = useState<string[]>([])
  // A lista de produtos da primeira ativação e o aviso antes de inativar
  // (27/11/2026)
  const [activating, setActivating] = useState<{
    id: string
    name: string
    products: BaseProduct[]
    papers?: boolean
  } | null>(null)
  // A biblioteca de papéis logo depois de ativar a Gráfica Rápida, só no
  // LITE (23/12/2026): no PRO os papéis ficam em Materiais
  const [offerPapers, setOfferPapers] = useState(false)
  const { hasFeature } = usePlanFeatures()
  const papersInLite =
    hasFeature(FEATURES.PRODUCTS.PAPER_REGISTER) &&
    !hasFeature(FEATURES.COSTS.COST_BASE)
  const [inactivating, setInactivating] = useState<{
    id: string
    name: string
    impact: InactivationImpact
  } | null>(null)
  const [saving, setSaving] = useState(false)

  const { data, isLoading } = useQuery({
    staleTime: Infinity,
    queryKey: ['sector-list', searchParams],
    queryFn: () =>
      getDataOld({
        route: 'sectorRoute',
        filters: searchParams,
        perPage: '999',
      }),
  })

  const sectorsArray: ListSectorDataType[] = data?.data || []
  const hasData = sectorsArray.length

  const queryClient = useQueryClient()
  const { notifyActionError } = usePlanErrorToast()

  const release = (id: string) =>
    setIsSwitching((prev) => prev.filter((switchingId) => switchingId !== id))

  const handleSwitchChange = async (
    id: string,
    value: boolean,
    kind?: string,
  ) => {
    if (isSwitching.includes(id) || kind === 'ADMINISTRATIVE') return

    setIsSwitching((prev) => [...prev, id])
    const name = sectorsArray.find((sector) => sector.id === id)?.name ?? ''

    if (value) {
      // Na primeira ativação, a empresa escolhe os produtos do setor
      const list = await getItem({ route: `/sector/${id}/base-products` })
      if (list.success && list.data?.pending) {
        setActivating({
          id,
          name,
          products: list.data.products,
          papers: list.data.papers,
        })
        return
      }
    } else {
      const impact = await getItem({
        route: `/sector/${id}/inactivation-impact`,
      })
      // Com material ou produto no setor, a janela pede o destino de cada
      // um antes de inativar (29/12/2026)
      if (
        impact.success &&
        (impact.data?.ownProducts > 0 ||
          impact.data?.passingProducts > 0 ||
          impact.data?.materials?.length > 0)
      ) {
        setInactivating({ id, name, impact: impact.data })
        return
      }
    }
    await saveSwitch(id, value)
  }

  const confirmActivation = async (codes: string[]) => {
    if (!activating) return
    setSaving(true)
    const res = await createItemNew({
      route: `/sector/${activating.id}/activate`,
      data: { codes },
    })
    setSaving(false)
    if (!res.success) {
      notifyActionError(res)
      return
    }
    queryClient.invalidateQueries()
    release(activating.id)
    if (activating.papers && papersInLite) setOfferPapers(true)
    setActivating(null)
  }

  const confirmInactivation = async (choice?: InactivationChoice) => {
    if (!inactivating) return
    setSaving(true)
    if (!choice) {
      await saveSwitch(inactivating.id, false)
      setSaving(false)
      setInactivating(null)
      return
    }
    const res = await createItemNew({
      route: `/sector/${inactivating.id}/inactivate`,
      data: choice,
    })
    setSaving(false)
    if (!res.success) {
      // A janela fica aberta: a lista pode ter mudado, e a pessoa não perde
      // o que já escolheu
      notifyActionError(res)
      return
    }
    queryClient.invalidateQueries()
    release(inactivating.id)
    setInactivating(null)
  }

  const saveSwitch = async (id: string, value: boolean) => {
    const res = await updateItemNew({
      route: `/sector/${id}`,
      data: { isActive: value },
    })

    if (!res.success) {
      // A chave volta a ficar livre: antes, ficava carregando para sempre.
      setIsSwitching((prev) => prev.filter((switchingId) => switchingId !== id))
      // Setores são recurso de plano: o servidor recusa sem ele.
      notifyActionError(res)
      return
    }

    queryClient.invalidateQueries()
    setIsSwitching((prev) => prev.filter((switchingId) => switchingId !== id))
  }

  // A ordem dos setores (28/11/2026): a seta troca o setor com o vizinho do
  // mesmo bloco da lista (os de produção ativos, os inativos, os de apoio)
  const [ordering, setOrdering] = useState(false)
  const sameBlock = (a?: ListSectorDataType, b?: ListSectorDataType) =>
    !!a && !!b && a.kind === b.kind && a.isActive === b.isActive

  const move = async (index: number, step: -1 | 1) => {
    const target = index + step
    if (ordering || !sameBlock(sectorsArray[index], sectorsArray[target])) {
      return
    }
    const ids = sectorsArray.map((sector) => sector.id)
    ids[index] = sectorsArray[target].id
    ids[target] = sectorsArray[index].id
    setOrdering(true)
    const res = await createItemNew({ route: '/sector/order', data: { ids } })
    if (!res.success) notifyActionError(res)
    await queryClient.invalidateQueries()
    setOrdering(false)
  }

  return (
    <div className="space-y-5">
      {activating && (
        <ActivateSectorDialog
          key={activating.id}
          sectorName={activating.name}
          products={activating.products}
          saving={saving}
          onCancel={() => {
            release(activating.id)
            setActivating(null)
          }}
          onConfirm={confirmActivation}
        />
      )}
      {offerPapers && (
        <PaperLibraryDialog startOpen onClose={() => setOfferPapers(false)} />
      )}
      {inactivating && (
        <InactivateSectorDialog
          key={inactivating.id}
          sectorName={inactivating.name}
          impact={inactivating.impact}
          saving={saving}
          onCancel={() => {
            release(inactivating.id)
            setInactivating(null)
          }}
          onConfirm={confirmInactivation}
        />
      )}
      <Topbar
        title="Configuração de setores"
        supportText="Ative os setores que a sua empresa tem e crie os que faltam. Cada empresa divide a produção de um jeito."
        previousPage="/configuracoes/empresa-e-sistema"
        primaryCta={
          <PermissionGate permissions={['company_settings:sectors:create']}>
            <Button
              type="button"
              onClick={() => {
                setRowData(undefined)
                setOpenDialog('edit')
              }}
            >
              <Icon icon={IconPlus} size="sm" />
              Novo setor
            </Button>
          </PermissionGate>
        }
      />
      <ProductionSectorsNotice />
      <div className="space-y-2">
        <Card>
          {!isLoading && !hasData ? (
            <ListDataTotalEmpty
              icon={IconSettingsOff}
              title="Nenhum setor encontrado"
              description=""
            />
          ) : (
            <>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50">
                      <TableHead>
                        <span className="inline-flex items-center gap-1.5">
                          Setor
                          {/* Para que serve a ordem (Maicol, 30/12/2026) */}
                          <InfoHint title="Ordem dos setores">
                            <p>
                              Use as setas no fim de cada linha para pôr os
                              setores na ordem em que o trabalho passa pela
                              empresa.
                            </p>
                            <p>
                              Essa ordem aparece nas listas de setores, na
                              produção e no orçamento. No orçamento, a Criação
                              vem sempre primeiro e a Instalação por último.
                            </p>
                          </InfoHint>
                        </span>
                      </TableHead>
                      <TableHead className="flex justify-end items-center gap-4 pr-20">
                        Ativo
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      <TableSkeletonRows cols={2} rows={16} />
                    ) : sectorsArray?.length ? (
                      sectorsArray.map((item, index) => {
                        return (
                          <TableRow key={item?.id}>
                            <TableCell className="flex items-center gap-3">
                              {/* O setor com a cor dele (área 9 §4.14) */}
                              <SectorIcon
                                size="lg"
                                sectorId={item?.id}
                                name={item?.name}
                                icon={item?.icon}
                                state={item?.isActive ? 'default' : 'muted'}
                                className="[&_path]:stroke-[3px]"
                              />
                              <p className="font-medium">{item?.name || '-'}</p>
                            </TableCell>
                            <TableCell>
                              <div className="flex justify-end items-center gap-4">
                                <Switch
                                  id="isActive"
                                  checked={item?.isActive}
                                  onCheckedChange={(value) =>
                                    handleSwitchChange(
                                      item?.id,
                                      value,
                                      item?.kind,
                                    )
                                  }
                                  disabled={
                                    isSwitching.includes(item.id) ||
                                    item?.kind === 'ADMINISTRATIVE'
                                  }
                                />
                                <TooltipProvider>
                                  <PermissionGate
                                    permissions={[
                                      'company_settings:sectors:edit',
                                    ]}
                                  >
                                    <ActionButton
                                      Icon={IconChevronUp}
                                      tooltip="Subir na ordem"
                                      disabled={
                                        ordering ||
                                        !sameBlock(
                                          item,
                                          sectorsArray[index - 1],
                                        )
                                      }
                                      onClick={() => move(index, -1)}
                                    />
                                    <ActionButton
                                      Icon={IconChevronDown}
                                      tooltip="Descer na ordem"
                                      disabled={
                                        ordering ||
                                        !sameBlock(
                                          item,
                                          sectorsArray[index + 1],
                                        )
                                      }
                                      onClick={() => move(index, 1)}
                                    />
                                  </PermissionGate>
                                  <PermissionGate
                                    permissions={[
                                      'company_settings:sectors:edit',
                                    ]}
                                  >
                                    <ActionButton
                                      Icon={IconPencil}
                                      tooltip="Editar"
                                      onClick={() => {
                                        setRowData(item)
                                        setOpenDialog('edit')
                                      }}
                                    />
                                  </PermissionGate>
                                </TooltipProvider>
                              </div>
                            </TableCell>
                          </TableRow>
                        )
                      })
                    ) : null}
                  </TableBody>
                </Table>
              </CardContent>
              <EditItemDialog
                open={openDialog === 'edit'}
                setOpen={setOpenDialog}
                rowData={rowData}
                searchParams={searchParams}
              />
            </>
          )}
        </Card>
      </div>
    </div>
  )
}
