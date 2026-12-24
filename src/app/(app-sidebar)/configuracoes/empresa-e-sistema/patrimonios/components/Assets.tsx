'use client'

// React / Next
import Link from 'next/link'
import { Fragment, useEffect, useRef, useState } from 'react'

// UI
import {
  Table,
  TableRow,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { TooltipProvider } from '@/components/ui/tooltip'
import { Card, CardContent, CardFooter } from '@/components/ui/card'

// Components
import { Topbar } from '@/components/common/Topbar'
import Image from 'next/image'
import { NewAssetModal } from './NewAsset'
import { TableFiltersHeader } from '@/components/common/TableHeader'
import { SelectBasic } from '@/components/common/form/FormSelect'
import { updateFilterParam } from '@/lib/filter-utils'
import { useSearchParams } from 'next/navigation'
import { useRouter } from '@/hooks/useRouter'
import { AssetDialog, type AssetTab } from './AssetDialog'
import { ActionButton } from '@/components/common/ActionButton'
import { TableSkeletonRows } from '@/components/common/TableSkeleton'
import { FetchingRegion } from '@/components/common/FetchingRegion'
import { PermissionGate } from '@/components/common/PermissionGate'
import {
  FilteredDataEmpty,
  ListDataTotalEmpty,
} from '@/components/common/TableEmptyState'

// Types
import type { SearchParamsType } from '@/types/coreTypes'
import type { AssetKind } from '../types'

// Actions
import { getAssets, getAssetGroups } from '@/actions/asset'

// Hooks / Store / Consts
import { formatCurrencyToBrl } from '@/lib/utils'
import { useSector } from '@/hooks/queries/useSector'
import {
  assetKindObj,
  assetUnitShort,
  assetLifeStatusObj,
} from '@/consts/assets'

// Third-party
import { useQuery, keepPreviousData } from '@tanstack/react-query'

// Icons
import {
  IconPencil,
  IconLayersLinked,
  IconBuildingWarehouse,
} from '@tabler/icons-react'

const kindOrder: AssetKind[] = ['MACHINES', 'FURNITURE', 'VEHICLES']

// Sem depreciação calculada mostra `-`, nunca R$ 0,00 (design.md §7)
const formatValue = (value: number | null) =>
  value === null ? '-' : formatCurrencyToBrl(value)

// Classe do título da página no teste de layout (não é texto de tela)
const PAGE_TITLE_TEST = { title: ['!text-[26px]'].join('') }

export function Assets({ searchParams }: SearchParamsType) {
  // Os setores do cadastro da empresa (os ativos), e não uma lista fixa: o bem
  // grava o setor pelo id
  const { data: sectorsData } = useSector()
  const sectors = (sectorsData || [])
    .filter((sector) => sector.isActive)
    .map((sector) => ({ value: sector.id, label: sector.name }))

  // O bem aberto na janela dele. `?patrimonio=<id>` abre direto (o link da
  // antiga página do bem leva para cá)
  const [openAsset, setOpenAsset] = useState<{
    id: string
    tab: AssetTab
    // O processo escolhido ao cadastrar a impressora gráfica
    process?: 'quickPrint' | 'offset'
  } | null>(null)
  const linked =
    typeof searchParams?.patrimonio === 'string' ? searchParams.patrimonio : ''
  useEffect(() => {
    if (linked) setOpenAsset({ id: linked, tab: 'asset' })
  }, [linked])

  const { data: groupsData } = useQuery({
    staleTime: Infinity,
    queryKey: ['asset-groups'],
    queryFn: () => getAssetGroups(),
  })

  const { data, isLoading, isPlaceholderData } = useQuery({
    staleTime: Infinity,
    // Filtro, busca e página mantêm a lista anterior até a nova chegar
    placeholderData: keepPreviousData,
    queryKey: ['assets', searchParams],
    queryFn: () => getAssets({ filters: searchParams }),
  })

  const assets = data?.data || []
  const router = useRouter()
  const params = useSearchParams()
  const filtered = !!searchParams?.search || !!searchParams?.sectorId
  const hasAny = assets.length > 0
  // O grupo leva unidade e setor: o bem só entra em grupo igual (P-5.2)
  const groups = (groupsData?.data || []).map((group) => ({
    value: group.id,
    label: group.name,
    unit: group.unit,
    sectorId: group.sectorId,
    members: group.members,
  }))

  // "Grupos de bens" só aparece quando há o que agrupar (18/12/2026): um
  // grupo já com bens, ou dois bens detalhados de mesma unidade e setor.
  // Depois que apareceu, fica: a busca não esconde o botão
  const pairKey = (asset: (typeof assets)[number]) =>
    asset.detailed && asset.unit && !asset.inactivatedAt
      ? `${asset.unit}:${asset.sectorId ?? ''}`
      : null
  const pairKeys = assets.map(pairKey).filter(Boolean)
  const canGroupNow =
    groups.some((group) => group.members.length > 0) ||
    assets.some((asset) => asset.groupId) ||
    new Set(pairKeys).size < pairKeys.length
  const canGroupRef = useRef(false)
  if (canGroupNow) canGroupRef.current = true
  const canGroup = canGroupRef.current

  const grouped = kindOrder
    .map((kind) => ({
      kind,
      assets: assets.filter((asset) => asset.kind === kind),
    }))
    .filter((item) => item.assets.length)

  return (
    <TooltipProvider>
      <div className="space-y-5">
        <Topbar
          title="Patrimônios"
          // Título 2 px menor: teste de layout só no patrimônio (Maicol,
          // 20/12/2026)
          classNames={PAGE_TITLE_TEST}
          previousPage="/configuracoes/empresa-e-sistema"
          supportText="Máquinas, equipamentos, móveis e veículos da empresa"
          primaryCta={
            <div className="flex flex-wrap gap-2">
              {canGroup && (
                <Button
                  variant="neutralOutline"
                  LeftIcon={IconLayersLinked}
                  asChild
                >
                  <Link href="/configuracoes/empresa-e-sistema/patrimonios/grupos">
                    Grupos de bens
                  </Link>
                </Button>
              )}
              <PermissionGate permissions={['cost:base:edit']}>
                <NewAssetModal
                  sectors={sectors}
                  groups={groups}
                  onCreated={(asset, process) =>
                    setOpenAsset({
                      id: asset.id,
                      // A impressora gráfica segue pela impressão; os outros
                      // bens detalhados, pelas configurações produtivas
                      tab: process
                        ? 'print'
                        : asset.detailed
                          ? 'setups'
                          : 'asset',
                      process,
                    })
                  }
                />
              </PermissionGate>
            </div>
          }
        />
        <Card>
          {/* A busca e o filtro de setor (19/12/2026): a lista já aceitava a
              busca pelo endereço, mas não tinha onde digitar. Ficam fora do
              estado vazio: quem buscou e não achou precisa limpar a busca.
              Somem na empresa sem nenhum patrimônio */}
          {(hasAny || filtered) && (
            <TableFiltersHeader searchParams={searchParams || {}}>
              {sectors.length > 1 && (
                <SelectBasic
                  name="setor"
                  label="Setor"
                  className="w-full sm:w-[220px]"
                  options={[{ value: 'all', label: 'Todos' }, ...sectors]}
                  value={searchParams?.sectorId || 'all'}
                  onChange={(value) =>
                    updateFilterParam('sectorId', String(value), {
                      router,
                      params,
                    })
                  }
                />
              )}
            </TableFiltersHeader>
          )}
          <FetchingRegion isFetching={isPlaceholderData}>
            {!isLoading && !assets.length ? (
              filtered ? (
                <FilteredDataEmpty description="Nenhum patrimônio encontrado." />
              ) : (
                <ListDataTotalEmpty
                  icon={IconBuildingWarehouse}
                  title="Sem patrimônios cadastrados"
                  description="Cadastre seu primeiro patrimônio"
                />
              )
            ) : (
              <>
                <CardContent>
                  <Table className="min-w-[940px]">
                    <TableHeader>
                      <TableRow className="bg-gray-50">
                        <TableHead className="w-[26%] min-w-[200px]">
                          Patrimônio
                        </TableHead>
                        <TableHead className="w-[14%]">Setor</TableHead>
                        <TableHead className="w-[12%]">Unidade</TableHead>
                        <TableHead className="w-[14%] text-right">
                          Volume previsto
                        </TableHead>
                        <TableHead className="w-[14%] text-right">
                          Depreciação mensal
                        </TableHead>
                        <TableHead className="w-[14%]">Status</TableHead>
                        <TableHead className="w-[6%]" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {isLoading ? (
                        <TableSkeletonRows cols={7} />
                      ) : (
                        grouped.map(({ kind, assets: kindAssets }) => (
                          <Fragment key={kind}>
                            <TableRow className="bg-gray-50 hover:bg-gray-50">
                              <TableCell colSpan={7}>
                                <div className="flex items-center gap-2">
                                  <span className="font-medium">
                                    {assetKindObj[kind]}
                                  </span>
                                  <Badge variant="neutralLight">
                                    {kindAssets.length}
                                  </Badge>
                                </div>
                              </TableCell>
                            </TableRow>
                            {kindAssets.map((asset) => (
                              <TableRow key={asset.id}>
                                <TableCell>
                                  <div className="flex items-center gap-3">
                                    {asset.imageUrl && (
                                      <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-md border border-gray-200">
                                        <Image
                                          fill
                                          unoptimized
                                          src={asset.imageUrl}
                                          alt={asset.name}
                                          className="object-cover"
                                        />
                                      </div>
                                    )}
                                    <div>
                                      <p className="font-medium">
                                        {asset.name}
                                      </p>
                                      <p className="text-sm text-gray">
                                        {asset.detailed
                                          ? 'Cadastro detalhado'
                                          : 'Cadastro simplificado'}
                                      </p>
                                    </div>
                                  </div>
                                </TableCell>
                                <TableCell>{asset.sector || '-'}</TableCell>
                                <TableCell>
                                  {asset.unit
                                    ? assetUnitShort[asset.unit]
                                    : '-'}
                                </TableCell>
                                <TableCell className="text-right">
                                  {asset.monthlyProductivity === null ||
                                  !asset.unit
                                    ? '-'
                                    : `${asset.monthlyProductivity} ${assetUnitShort[asset.unit]}/mês`}
                                </TableCell>
                                <TableCell numeric>
                                  {formatValue(asset.monthlyDepreciation)}
                                </TableCell>
                                <TableCell>
                                  <Badge
                                    status
                                    variant={
                                      assetLifeStatusObj[asset.status].variant
                                    }
                                  >
                                    {assetLifeStatusObj[asset.status].text}
                                  </Badge>
                                </TableCell>
                                <TableCell>
                                  <div className="flex justify-end gap-1">
                                    {/* Um registro, um lugar (§19): o lápis
                                        abre o bem inteiro, em abas */}
                                    <ActionButton
                                      Icon={IconPencil}
                                      tooltip={`Editar ${asset.name}`}
                                      onClick={() =>
                                        setOpenAsset({
                                          id: asset.id,
                                          tab: 'asset',
                                        })
                                      }
                                    />
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                          </Fragment>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
                {!isLoading && (
                  <CardFooter className="text-sm text-gray">
                    {assets.length}{' '}
                    {assets.length === 1 ? 'patrimônio' : 'patrimônios'}
                  </CardFooter>
                )}
              </>
            )}
          </FetchingRegion>
        </Card>
      </div>
      <AssetDialog
        assetId={openAsset?.id ?? null}
        open={!!openAsset}
        initialTab={openAsset?.tab}
        printProcess={openAsset?.process}
        onOpenChange={(open) => !open && setOpenAsset(null)}
        onOpenOther={(id) => setOpenAsset({ id, tab: 'asset' })}
        sectors={sectors}
        groups={groups}
      />
    </TooltipProvider>
  )
}
