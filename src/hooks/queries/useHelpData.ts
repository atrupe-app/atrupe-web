'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useIsFetching, useQuery } from '@tanstack/react-query'
import { getItem } from '@/actions/_cruds'

export interface HelpData {
  files: string[]
  video: string
}

// A ajuda sai depois da tela (B2, 03/12/2026): quando as leituras da tela
// param por um instante, ou no máximo depois de 8 s
const QUIETO_MS = 300
const ESPERA_MAXIMA_MS = 8000

function useTelaCarregada(pathname: string) {
  const lendo = useIsFetching({
    predicate: (query) => query.queryKey[0] !== 'help-data',
  })
  const [carregada, setCarregada] = useState<string | null>(null)

  useEffect(() => {
    if (carregada === pathname) return
    const limite = setTimeout(() => setCarregada(pathname), ESPERA_MAXIMA_MS)
    return () => clearTimeout(limite)
  }, [pathname, carregada])

  useEffect(() => {
    if (carregada === pathname || lendo > 0) return
    const quieto = setTimeout(() => setCarregada(pathname), QUIETO_MS)
    return () => clearTimeout(quieto)
  }, [pathname, carregada, lendo])

  return carregada === pathname
}

export function useHelpData() {
  const pathname = usePathname()
  const telaCarregada = useTelaCarregada(pathname)

  const { data, isLoading } = useQuery({
    queryKey: ['help-data', pathname],
    queryFn: async () => {
      const response = await getItem({
        route: `/academy/help-by-page?page=${encodeURIComponent(pathname)}`,
      })
      if (response.success && response.data) {
        return response.data as HelpData
      }
      return null
    },
    staleTime: Infinity,
    enabled: !!pathname && telaCarregada,
  })

  return {
    helpData: data ?? null,
    isLoading,
  }
}
