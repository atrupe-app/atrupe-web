'use client'

// React Imports
import { PropsWithChildren, useState } from 'react'

// Next Imports
import { usePathname } from 'next/navigation'
import { useRouter } from '@/hooks/useRouter'

// UI component Imports
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input-uncontrolled'
import { CollapsibleFilters } from '@/components/common/CollapsibleFilters'

// Icon Imports
import { IconSearch } from '@tabler/icons-react'

// Utils
import { cn } from '@/lib/utils'

// Type Imports
import type { SearchParamsType } from '@/types/coreTypes'

interface Props extends PropsWithChildren, SearchParamsType {
  // Quantos filtros estão aplicados, para o número no funil do celular.
  // Sem ele, conta os parâmetros da URL que não são busca, aba, página nem
  // ordenação
  activeCount?: number
  // Uma linha só, sem os rótulos em cima (as telas da produção, 24/11/2026:
  // mais espaço para a agenda)
  compact?: boolean
  // A busca mais estreita, para os filtros caberem numa linha (as telas do
  // financeiro, 18/12/2026)
  narrowSearch?: boolean
}

// Largura de um filtro que divide a linha com os outros (18/12/2026): no
// celular ocupa a linha; a partir do tablet encolhe até `min` e cresce até
// `max`, para a faixa caber numa linha sem apertar. Classes escritas por
// extenso para o Tailwind as enxergar
export const FILTER_FLEX = {
  /** 110 a 220 px */
  md: 'w-full sm:w-auto sm:flex-1 sm:min-w-[110px] sm:max-w-[220px] [&_label]:whitespace-nowrap',
  /** 170 a 220 px */
  wide: 'w-full sm:w-auto sm:flex-1 sm:min-w-[170px] sm:max-w-[220px] [&_label]:whitespace-nowrap',
  /** 150 a 200 px */
  sm: 'w-full sm:w-auto sm:flex-1 sm:min-w-[150px] sm:max-w-[200px] [&_label]:whitespace-nowrap',
  /** 150 a 180 px */
  xs: 'w-full sm:w-auto sm:flex-1 sm:min-w-[150px] sm:max-w-[180px] [&_label]:whitespace-nowrap',
} as const

// Parâmetros da URL que não são filtro: não contam no número do funil.
// `endDate` anda junto com `startDate` (o período conta uma vez)
const NOT_FILTERS = new Set([
  'search',
  'page',
  'perPage',
  'limit',
  'status',
  'tab',
  'aba',
  'view',
  'orderBy',
  'sort',
  'endDate',
])

export function TableFiltersHeader({
  searchParams,
  children,
  activeCount,
  compact = false,
  narrowSearch = false,
}: Props) {
  const [search, setSearch] = useState(searchParams.search || '')

  const router = useRouter()
  const pathname = usePathname()

  const searchParamsObject = new URLSearchParams(searchParams)
  const params = new URLSearchParams(searchParamsObject.toString())

  const handleSearch = (e: React.SyntheticEvent) => {
    e.preventDefault()

    const query = search.trim()

    if (!query) {
      params.delete('search')
    } else {
      params.set('search', query)
    }

    params.delete('page')

    // Query vazia com `?` seria resolvida como URL relativa pelo Next e a
    // listagem não recarregaria; o pathname garante uma navegação real.
    const queryString = params.toString()
    router.push(queryString ? `${pathname}?${queryString}` : pathname)
  }

  const filtersApplied =
    activeCount ??
    Object.entries(searchParams || {}).filter(
      ([key, value]) => !NOT_FILTERS.has(key) && value && value !== 'all',
    ).length

  // No celular, os filtros e a busca ficam fechados atrás do funil e da lupa,
  // e a lista aparece primeiro (ajuste de mobile, 20/11/2026). A partir de
  // `sm` o wrapper some (display: contents) e a grade fica como sempre
  return (
    <CardHeader
      className={cn(
        'grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-4 items-end',
        compact && 'gap-3 items-center py-3',
      )}
    >
      {/* Sem filtros, a coluna deles fica vazia a partir do tablet para a
          busca continuar à direita, como antes dos filtros recolhíveis */}
      {children ? null : <div aria-hidden className="hidden sm:block" />}
      <CollapsibleFilters
        className="sm:contents"
        contentClassName="sm:order-1"
        searchClassName={cn('sm:order-2', !compact && 'sm:mt-1.5')}
        activeCount={filtersApplied}
        searchActive={!!searchParams.search}
        search={
          <form
            onSubmit={handleSearch}
            className="flex items-end gap-2 w-full lg:w-auto"
          >
            <div
              className={cn(
                'flex flex-col flex-1 lg:flex-none gap-2',
                narrowSearch ? 'lg:w-44' : 'lg:w-64',
              )}
            >
              <Label htmlFor="search" className={cn(compact && 'sr-only')}>
                Buscar
              </Label>
              <Input
                id="search"
                type="search"
                value={search}
                placeholder="Buscar por..."
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            {/* Secundário: a ação de destaque da tela é a do cabeçalho */}
            <Button
              type="submit"
              size="icon"
              variant="neutralOutline"
              // A lupa acompanha a altura do campo (22/12/2026)
              className="h-[var(--campo-h)] w-[var(--campo-h)]"
              title="Buscar"
              aria-label="Buscar"
              LeftIcon={IconSearch}
            />
          </form>
        }
      >
        {children ? (
          <div
            className={cn(
              'flex flex-wrap gap-4 items-end',
              compact && 'gap-2 items-center',
            )}
          >
            {children}
          </div>
        ) : null}
      </CollapsibleFilters>
    </CardHeader>
  )
}
