'use client'

import { useQuery } from '@tanstack/react-query'
import { getSaleComposition } from '@/actions/assembly'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'

type Args = Omit<Parameters<typeof getSaleComposition>[0], 'variationId'>

/**
 * O preço do item quando o produto acompanha a composição (DC-14): o
 * servidor calcula na medida e com as escolhas do vendedor. Nulo quando vale
 * o preço do cadastro. `key` identifica a medida e as escolhas; enquanto
 * `pending`, o preço ainda é o da medida anterior.
 */
export function useCompositionPrice(args: Args | null) {
  const key = args ? JSON.stringify(args) : ''
  const settledKey = useDebouncedValue(key)
  const { data, isLoading } = useQuery({
    enabled: !!settledKey,
    staleTime: 60_000,
    queryKey: ['composition-price', settledKey],
    queryFn: () => getSaleComposition(JSON.parse(settledKey) as Args),
  })
  const pending = key !== settledKey || isLoading

  return {
    key,
    pending,
    price: !key || pending ? null : (data?.data?.price ?? null),
  }
}
