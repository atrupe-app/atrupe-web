'use client'

// React
import { FILTER_FLEX } from '@/components/common/TableHeader'
import { AccountCompanySelect } from '@/components/common/form/global-inputs/AccountCompanySelect'
import { MoreFilters } from '@/components/common/MoreFilters'
import { useRouter } from '@/hooks/useRouter'
import type { DateRange } from 'react-day-picker'

// Components
import { DateRangePickerBasic } from '@/components/common/form/DateRangePickerBasic'
import { SelectBasic } from '@/components/common/form/FormSelect'
import { ActionButton } from '@/components/common/ActionButton'
import { TooltipProvider } from '@/components/ui/tooltip'
import { IconSortAscending, IconSortDescending } from '@tabler/icons-react'
import { SelectSerieField } from '@/components/common/form/global-inputs/SeriesSelectField'
import { SelectSellerField } from '@/components/common/form/global-inputs/SellersSelectField'

// Hooks
import { useQuotationTag } from '@/hooks/queries/useQuotationTag'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { FEATURES } from '@/consts/features'

// Types
import type { SearchParamsType } from '@/types/coreTypes'

export function QuotationsFilter({ searchParams }: SearchParamsType) {
  const router = useRouter()

  // Filtro por marcador de acompanhamento (CRM fase 1): só com o recurso dos
  // marcadores. O número é quantos orçamentos em negociação têm cada um
  const { hasFeature } = usePlanFeatures()
  const showTagFilter = hasFeature(FEATURES.SALES.QUOTATION_STATUS_COLUMN)
  const { data: tags } = useQuotationTag()
  const tagOptions = (tags || []).map((tag) => ({
    value: tag.id,
    label:
      typeof tag.quotations === 'number'
        ? `${tag.title} (${tag.quotations})`
        : tag.title,
  }))

  const orderBy =
    searchParams?.orderBy === 'nextContactAt' ? 'nextContactAt' : 'createdAt'
  // Padrão: criação do mais novo para o mais antigo; próximo contato do mais
  // próximo para o mais distante
  const sort =
    searchParams?.sort === 'asc' || searchParams?.sort === 'desc'
      ? searchParams.sort
      : orderBy === 'nextContactAt'
        ? 'asc'
        : 'desc'

  const searchParamsObject = new URLSearchParams(searchParams)
  const params = new URLSearchParams(searchParamsObject.toString())

  const hasUrlParams = searchParams?.startDate && searchParams?.endDate

  const formatDateToISO = (date: Date): string => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  const parseDateFromISO = (dateString: string): Date => {
    const [year, month, day] = dateString.split('-').map(Number)
    return new Date(year, month - 1, day, 12, 0, 0, 0)
  }

  const getDefaultDateRange = (): DateRange | undefined => {
    if (hasUrlParams) {
      return {
        from: parseDateFromISO(searchParams.startDate!),
        to: parseDateFromISO(searchParams.endDate!),
      }
    }

    return undefined
  }

  const defaultDateRange = getDefaultDateRange()

  const handleFilter = (key: string, value: string) => {
    if (!value || value === 'all') {
      params.delete(key)
    } else {
      params.set(key, value)
    }

    params.delete('page')

    router.push(`?${params.toString()}`)
  }

  // Dentro de "Mais filtros" (Maicol, 22/12/2026): à vista, só o período,
  // o vendedor e a busca. A ordem conta como em uso quando sai do padrão
  const MORE_KEYS = ['serieId', 'tagId', 'subCompanyId', 'orderBy', 'sort']
  const moreActive = MORE_KEYS.filter((key) =>
    searchParamsObject.get(key),
  ).length
  const clearMore = () => {
    MORE_KEYS.forEach((key) => params.delete(key))
    params.delete('page')
    router.push(`?${params.toString()}`)
  }

  const handleDateRangeChange = (range: DateRange | undefined) => {
    if (range?.from && range?.to) {
      params.set('startDate', formatDateToISO(range.from))
      params.set('endDate', formatDateToISO(range.to))
    } else {
      params.delete('startDate')
      params.delete('endDate')
    }

    params.delete('page')

    router.push(`?${params.toString()}`)
  }

  return (
    <>
      <DateRangePickerBasic
        label="Período"
        placeholder="Todos"
        className={FILTER_FLEX.wide}
        value={defaultDateRange}
        onChange={handleDateRangeChange}
      />
      <SelectSellerField
        name="seller"
        label="Vendedor"
        width={FILTER_FLEX.md}
        noForm
        value={searchParams?.sellerId || 'all'}
        onChange={(value) => handleFilter('sellerId', value)}
      />
      <MoreFilters activeCount={moreActive} onClear={clearMore}>
        <SelectSerieField
          name="serie"
          label="Série"
          width={FILTER_FLEX.md}
          noForm
          value={searchParams?.serieId || 'all'}
          onChange={(value) => handleFilter('serieId', value)}
        />
        {showTagFilter ? (
          <SelectBasic
            name="tag"
            label="Fase"
            className={FILTER_FLEX.md}
            options={[{ value: 'all', label: 'Todos' }, ...tagOptions]}
            value={searchParams?.tagId || 'all'}
            onChange={(value) => handleFilter('tagId', value)}
          />
        ) : null}
        {/* Ordenação (27/10/2026): pela data de criação ou pela do próximo
          contato, crescente ou decrescente; os grupos da lista seguem */}
        <div className="flex items-end gap-2">
          <SelectBasic
            name="orderBy"
            label="Ordenar por"
            className="w-full sm:w-[200px]"
            options={[
              { value: 'createdAt', label: 'Data de criação' },
              // Pelo próximo contato só com o acompanhamento (CRM-7)
              ...(hasFeature(FEATURES.SALES.SALES_FOLLOW_UP)
                ? [{ value: 'nextContactAt', label: 'Próximo contato' }]
                : []),
            ]}
            value={orderBy}
            onChange={(value) =>
              handleFilter('orderBy', value === 'createdAt' ? '' : value)
            }
          />
          <TooltipProvider>
            <ActionButton
              tooltip={
                sort === 'asc' ? 'Mais novo primeiro' : 'Mais antigo primeiro'
              }
              size="iconMd"
              // Da altura do campo ao lado (22/12/2026)
              className="h-[var(--campo-h)] w-[var(--campo-h)]"
              variant="neutralOutline"
              Icon={sort === 'asc' ? IconSortDescending : IconSortAscending}
              onClick={() =>
                handleFilter('sort', sort === 'asc' ? 'desc' : 'asc')
              }
            />
          </TooltipProvider>
        </div>
        {/* A empresa (CNPJ), na conta com duas ou mais (LL-1) */}
        <AccountCompanySelect
          withAll
          value={searchParams?.subCompanyId as string | undefined}
          onChange={(value) => handleFilter('subCompanyId', value)}
        />
      </MoreFilters>
    </>
  )
}
