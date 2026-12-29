'use client'

// Filtros de Separar materiais: setor e grupo, com a busca do cabeçalho. A
// tela já tem todos os produtos, então as opções e o filtro saem deles.

// Next
import { useSearchParams } from 'next/navigation'
import { useRouter } from '@/hooks/useRouter'

// Components
import { FILTER_FLEX } from '@/components/common/TableHeader'
import { SelectBasic } from '@/components/common/form/FormSelect'

// Utils
import { updateFilterParam } from '@/lib/filter-utils'

// Types
import type { SearchParamsType } from '@/types/coreTypes'
import type { SeparateProduct } from '../types'

const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

/** Os produtos do filtro. A busca acha por palavras do nome ou do código. */
export const filterProducts = (
  products: SeparateProduct[],
  { sectorId, categoryId, search = '' }: SearchParamsType['searchParams'] = {},
) => {
  const words = plain(search).split(/\s+/)
  return products.filter((product) => {
    const text = plain(`${product.name} ${product.code ?? ''}`)
    return (
      (!sectorId || product.sectorId === sectorId) &&
      (!categoryId || product.categoryId === categoryId) &&
      words.every((word) => text.includes(word))
    )
  })
}

const optionsOf = (names: Map<string, string>) => [
  { value: 'all', label: 'Todos' },
  ...Array.from(names, ([value, label]) => ({ value, label })).sort((a, b) =>
    a.label.localeCompare(b.label),
  ),
]

interface Props extends SearchParamsType {
  /** Os das duas abas: o setor escolhido continua no seletor depois que todos
   * os produtos dele passam */
  products: SeparateProduct[]
}

export function SeparateFilter({ searchParams, products }: Props) {
  const router = useRouter()
  const params = useSearchParams()
  const { sectorId, categoryId } = searchParams || {}

  const sectors = new Map(products.map((p) => [p.sectorId, p.sector]))
  // Com o setor escolhido, só os grupos que têm produto nele
  const categories = new Map(
    products
      .filter((p) => !sectorId || p.sectorId === sectorId)
      .map((p) => [p.categoryId, p.category]),
  )

  const setSector = (value: string) => {
    const withoutCategory = new URLSearchParams(params.toString())
    withoutCategory.delete('categoryId')
    updateFilterParam('sectorId', value, { router, params: withoutCategory })
  }

  return (
    <>
      <SelectBasic
        name="setor"
        label="Setor"
        className={FILTER_FLEX.md}
        options={optionsOf(sectors)}
        value={sectorId || 'all'}
        onChange={(value) => setSector(String(value))}
      />
      <SelectBasic
        name="grupo"
        label="Grupo"
        className={FILTER_FLEX.md}
        options={optionsOf(categories)}
        value={categoryId || 'all'}
        onChange={(value) =>
          updateFilterParam('categoryId', String(value), { router, params })
        }
      />
    </>
  )
}
