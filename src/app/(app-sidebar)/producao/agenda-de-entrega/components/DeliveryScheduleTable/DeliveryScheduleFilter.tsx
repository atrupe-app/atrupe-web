'use client'

// React
import { FILTER_FLEX } from '@/components/common/TableHeader'
import { useRouter } from '@/hooks/useRouter'

// React
import { useMemo } from 'react'

// Components
import { SelectBasic } from '@/components/common/form/FormSelect'
import { DateRangePickerBasic } from '@/components/common/form/DateRangePickerBasic'
import { SelectSerieField } from '@/components/common/form/global-inputs/SeriesSelectField'
import { SelectSellerField } from '@/components/common/form/global-inputs/SellersSelectField'

// Hooks
import { useSector } from '@/hooks/queries/useSector'

// Types
import type { SearchParamsType } from '@/types/coreTypes'
import type { DateRange } from 'react-day-picker'

// AAAA-MM-DD do dia escolhido, sem passar por UTC (o dia não muda à noite)
const toKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

const fromKey = (key: string) => {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function DeliveryScheduleFilter({ searchParams }: SearchParamsType) {
  const router = useRouter()
  // A fila de um setor na própria agenda (GP-46, 29/10/2026): quem tem
  // vários setores vê só as entregas com etapa aberta naquele setor, sem
  // tela nova. Os setores administrativos não têm etapa
  const { data: sectors } = useSector()
  const sectorOptions = useMemo(
    () => [
      { value: 'all', label: 'Todos os setores' },
      ...(sectors || [])
        .filter((sector) => sector.isActive && sector.kind !== 'ADMINISTRATIVE')
        .map((sector) => ({ value: sector.id, label: sector.name })),
    ],
    [sectors],
  )

  const searchParamsObject = new URLSearchParams(searchParams)
  const params = new URLSearchParams(searchParamsObject.toString())

  const handleFilter = (key: string, value: string) => {
    if (!value || value === 'all') {
      params.delete(key)
    } else {
      params.set(key, value)
    }

    params.delete('page')

    router.push(`?${params.toString()}`)
  }

  // O período da entrega marcada (Start atualizado 01/12/2026, item 2): um
  // dia só é o mesmo dia nas duas pontas
  const period: DateRange | undefined =
    searchParams?.startDate && searchParams?.endDate
      ? {
          from: fromKey(String(searchParams.startDate)),
          to: fromKey(String(searchParams.endDate)),
        }
      : undefined

  const handlePeriod = (range: DateRange | undefined) => {
    if (range?.from && range?.to) {
      params.set('startDate', toKey(range.from))
      params.set('endDate', toKey(range.to))
    } else {
      params.delete('startDate')
      params.delete('endDate')
    }
    params.delete('page')
    router.push(`?${params.toString()}`)
  }

  return (
    <>
      <SelectSerieField
        noForm
        name="serie"
        label="Série"
        hideLabel
        allLabel="Todas as séries"
        width={FILTER_FLEX.sm}
        value={searchParams?.serieId || 'all'}
        onChange={(value) => handleFilter('serieId', value)}
      />
      <SelectSellerField
        noForm
        name="seller"
        label="Vendedor"
        hideLabel
        allLabel="Todos os vendedores"
        width={FILTER_FLEX.sm}
        value={searchParams?.sellerId || 'all'}
        onChange={(value) => handleFilter('sellerId', value)}
      />
      {/* O filtro é para quem tem vários setores (18/12/2026) */}
      {(sectorOptions.length > 2 || !!searchParams?.stageId) && (
        <SelectBasic
          name="stage"
          label="Setor"
          hideLabel
          className={FILTER_FLEX.sm}
          options={sectorOptions}
          value={searchParams?.stageId || 'all'}
          onChange={(value) => handleFilter('stageId', String(value ?? 'all'))}
        />
      )}
      {/* Sem rótulo, como os outros filtros da linha */}
      <DateRangePickerBasic
        label=""
        placeholder="Data da entrega"
        className="w-[230px]"
        value={period}
        onChange={handlePeriod}
      />
    </>
  )
}
