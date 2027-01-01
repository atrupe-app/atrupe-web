'use client'

// React / Next
import Link from 'next/link'
import { useState } from 'react'

// UI
import { TooltipProvider } from '@/components/ui/tooltip'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Card,
  CardHeader,
  CardTitle,
  CardFooter,
  CardContent,
  CardDescription,
} from '@/components/ui/card'

// Components
import { EditPriceModal } from './EditPriceModal'
import { PricingTable } from './PricingTable'
import { ApplySuggestedDialog } from './ApplySuggestedDialog'
import { Button } from '@/components/ui/button'
import { FetchingRegion } from '@/components/common/FetchingRegion'
import { PermissionGate } from '@/components/common/PermissionGate'
import { TablePagination } from '@/components/common/TablePagination'
import { TableFiltersHeader } from '@/components/common/TableHeader'
import {
  FilteredDataEmpty,
  ListDataTotalEmpty,
} from '@/components/common/TableEmptyState'
import { LoadError } from '@/app/(app-sidebar)/base-de-custos/components/LoadError'

// Types
import type { SearchParamsType } from '@/types/coreTypes'
import type { PriceRule, PricingGroup, PricingItem } from '../types'

// Actions
import { getPricingItems } from '@/actions/pricing'
import { updateMaterialPrice } from '@/actions/materials'

// Hooks / Store / Consts
import { pricingGroupObj } from '@/consts/pricing'
import { formatReferenceMonth } from '@/app/(app-sidebar)/base-de-custos/reference-month'

// Third-party
import {
  useQuery,
  useQueryClient,
  keepPreviousData,
} from '@tanstack/react-query'

// Icons
import { IconCurrencyReal, IconWand } from '@tabler/icons-react'

interface Props extends SearchParamsType {
  group: PricingGroup
  itemLabel: string
  description: string
  originLabel: string
}

const statusTabs = [
  { tab: 'todos', label: 'Todos' },
  { tab: 'PRICED', label: 'Com preço' },
  { tab: 'PENDING', label: 'Pendentes' },
  { tab: 'BELOW_COST', label: 'Abaixo do custo' },
  { tab: 'NO_COST', label: 'Sem custo' },
]

export function PricingList({
  group,
  itemLabel,
  description,
  originLabel,
  searchParams,
}: Props) {
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState<PricingItem>()
  // Os itens marcados para o preço sugerido em lote
  const [selected, setSelected] = useState<string[]>([])
  const [applying, setApplying] = useState(false)
  const status = (searchParams?.status as string) || 'todos'
  const search = searchParams?.search || ''

  const { data, isLoading, isPlaceholderData } = useQuery({
    staleTime: Infinity,
    // Trocar a situação mantém a lista anterior até a nova chegar
    placeholderData: keepPreviousData,
    queryKey: ['pricing-items', group, searchParams],
    queryFn: () => getPricingItems({ group, filters: searchParams }),
  })

  const items = data?.data?.items || []
  const lastPage = data?.data?.lastPage ?? 1
  // O custo de mão de obra e de máquinas é o do mês de referência da base de
  // custos; o de material e o de produto têm a data de cada um
  const referenceMonth =
    group === 'labor' || group === 'machines'
      ? formatReferenceMonth(data?.data?.referenceMonth)
      : ''

  // Trocar de situação mantém a busca e volta à primeira página
  const statusLink = (next: string) => {
    const params = new URLSearchParams({ status: next })
    if (search) params.set('search', search)

    return `?${params.toString()}`
  }

  // O preço do material é gravado no cadastro (DC-6), no material ou na
  // variação: o id do item é "mat:<material>[:<variação>]"
  const saveMaterialPrice = async (values: {
    rule: PriceRule
    price: number
    desiredMargin?: number
  }) => {
    const [, materialId, variationId] = (editing?.id || '').split(':')
    const response = await updateMaterialPrice({
      materialId: materialId || '',
      ...(variationId ? { variationId } : {}),
      ...values,
    })
    // O cadastro de materiais mostra o mesmo preço
    if (response.success) {
      queryClient.invalidateQueries({ queryKey: ['materials'] })
    }

    return response
  }

  const pageIds = items.map((item) => item.id)
  const allSelected =
    pageIds.length > 0 && pageIds.every((id) => selected.includes(id))
  const toggle = (id: string) =>
    setSelected((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id],
    )
  const togglePage = () =>
    setSelected((current) =>
      allSelected
        ? current.filter((id) => !pageIds.includes(id))
        : [...current, ...pageIds.filter((id) => !current.includes(id))],
    )

  return (
    <TooltipProvider>
      <Card>
        <CardHeader className="space-y-1.5">
          <CardTitle>{pricingGroupObj[group]}</CardTitle>
          <CardDescription>
            {description}
            {referenceMonth ? ` Mês de referência: ${referenceMonth}.` : ''}
          </CardDescription>
        </CardHeader>
        <div className="px-6">
          <Tabs value={status} className="overflow-x-auto">
            <TabsList>
              {statusTabs.map((tab) => (
                <TabsTrigger key={tab.tab} value={tab.tab} asChild>
                  <Link href={statusLink(tab.tab)}>{tab.label}</Link>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
        {/* As abas não cabiam na linha da busca numa janela de 1.085 px, e a
            busca saía do cartão (01/01/2027) */}
        <div className="flex flex-wrap items-center">
          <div className="pl-6 empty:hidden">
            <PermissionGate permissions={['cost:pricing:edit']}>
              <Button
                variant="neutralOutline"
                LeftIcon={IconWand}
                disabled={!selected.length}
                onClick={() => setApplying(true)}
              >
                Usar preço sugerido
                {selected.length ? ` (${selected.length})` : ''}
              </Button>
            </PermissionGate>
          </div>
          <div className="min-w-0 flex-1">
            <TableFiltersHeader searchParams={searchParams} compact />
          </div>
        </div>
        <FetchingRegion isFetching={isPlaceholderData}>
          {data && !data.success ? (
            <LoadError message={data.message} />
          ) : !isLoading && !items.length ? (
            status === 'todos' && !search ? (
              <ListDataTotalEmpty
                icon={IconCurrencyReal}
                title={`Nenhum ${itemLabel} para precificar`}
                description={`O custo vem ${originLabel}.`}
              />
            ) : (
              <FilteredDataEmpty description="Nenhum item atende à situação e à busca escolhidas." />
            )
          ) : (
            <>
              <CardContent>
                <PricingTable
                  group={group}
                  items={items}
                  isLoading={isLoading}
                  itemHeader={itemLabel === 'setor' ? 'Setor' : 'Item'}
                  selection={{
                    selected,
                    allSelected,
                    onToggle: toggle,
                    onTogglePage: togglePage,
                  }}
                  onPrice={setEditing}
                />
              </CardContent>
              <CardFooter className="flex-col items-stretch gap-4">
                <p className="text-sm text-gray">
                  O custo vem {originLabel} e não é editado aqui.{' '}
                  {group === 'products'
                    ? 'O preço é o do cadastro do produto: a margem mostra o resultado.'
                    : 'Preço praticado é livre: a margem mostra o resultado.'}
                </p>
                {lastPage > 1 ? (
                  <TablePagination
                    searchParams={searchParams}
                    lastPage={lastPage}
                  />
                ) : null}
              </CardFooter>
            </>
          )}
        </FetchingRegion>
      </Card>
      <ApplySuggestedDialog
        group={group}
        ids={selected}
        open={applying}
        onOpenChange={setApplying}
        onApplied={() => {
          setSelected([])
          queryClient.invalidateQueries({ queryKey: ['pricing-items'] })
        }}
      />

      <EditPriceModal
        group={group}
        item={editing}
        open={!!editing}
        onSave={group === 'materials' ? saveMaterialPrice : undefined}
        onOpenChange={() => setEditing(undefined)}
      />
    </TooltipProvider>
  )
}
