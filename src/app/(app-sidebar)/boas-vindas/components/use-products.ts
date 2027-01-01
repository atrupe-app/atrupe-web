'use client'

// Os produtos com preço único da conta, que a pergunta dos preços lista e a
// prévia da proposta usa de exemplo.

import { useQuery } from '@tanstack/react-query'

import { getItem } from '@/actions/_cruds'
import { ACCOUNT_SETUP_KEY } from '@/hooks/useAccountSetup'
import type { SetupProduct } from '@/types/account-setup'

export function useSetupProducts() {
  return useQuery({
    queryKey: [ACCOUNT_SETUP_KEY, 'prices'],
    queryFn: async () => {
      const res = await getItem({ route: '/account-setup/prices' })
      return res.success && Array.isArray(res.data?.products)
        ? (res.data.products as SetupProduct[])
        : null
    },
    refetchInterval: false,
    refetchOnWindowFocus: false,
    retry: false,
  })
}
