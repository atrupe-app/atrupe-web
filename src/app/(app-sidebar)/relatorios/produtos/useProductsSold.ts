'use client'

// A consulta dos produtos vendidos no período. A tabela e os gráficos do
// início da tela usam a mesma: um pedido só ao servidor

import { useQuery } from '@tanstack/react-query'

// Actions
import { getProductsSold } from '@/actions/products-report'

// Types
import type { SearchParamsType } from '@/types/coreTypes'

export function useProductsSold(
  searchParams: SearchParamsType['searchParams'],
) {
  return useQuery({
    queryKey: ['products-sold', searchParams],
    queryFn: () =>
      getProductsSold({
        sellerId: searchParams?.sellerId as string,
        originId: searchParams?.originId as string,
        clientId: searchParams?.clientId as string,
        serieId: searchParams?.serieId as string,
        startDate: searchParams?.startDate as string,
        endDate: searchParams?.endDate as string,
      }),
  })
}
