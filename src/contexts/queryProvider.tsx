'use client'

// Tanstack Imports
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { QueryClientProvider, QueryClient } from '@tanstack/react-query'

import { useEffect, useRef } from 'react'
import { useSession } from 'next-auth/react'

// Type Imports
import type { PropsWithChildren } from 'react'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: true,
      refetchInterval: 1000 * 60 * 15, // 15 minutes
    },
  },
})

/**
 * O que está guardado é da empresa em que foi buscado. Quando a sessão passa
 * para outra empresa sem recarregar a página (login com outra conta em outra
 * aba, por exemplo), tudo é buscado de novo. Sem isso, listas guardadas sem
 * prazo, como a de setores, continuavam mostrando os dados da conta anterior,
 * e salvar um produto com um setor dela dava "Setor não encontrado"
 * (27/11/2026).
 */
function CompanyCacheGuard() {
  const { data: session } = useSession()
  const companyId = session?.company?.id
  const last = useRef<string | undefined>(undefined)

  useEffect(() => {
    if (!companyId) return
    if (last.current && last.current !== companyId) queryClient.resetQueries()
    last.current = companyId
  }, [companyId])

  return null
}

export function QueryProvider({ children }: PropsWithChildren) {
  return (
    <QueryClientProvider client={queryClient}>
      <CompanyCacheGuard />
      {process.env.NODE_ENV === 'development' && (
        <ReactQueryDevtools
          initialIsOpen={false}
          // buttonPosition="bottom-left"
        />
      )}
      {children}
    </QueryClientProvider>
  )
}
