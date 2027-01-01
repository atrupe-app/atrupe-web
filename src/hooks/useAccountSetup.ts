// O progresso da configuração inicial (31/12/2026). O cartão do painel, o
// anel do botão do assistente e a tela de boas-vindas leem daqui; a API
// confere o que está pronto nos dados da conta. Quem não pode editar a
// empresa nem pergunta.

import { useCallback } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'

import { getItem } from '@/actions/_cruds'
import { usePermissions } from '@/hooks/usePermissions'
import type { SetupProgress } from '@/types/account-setup'

export const ACCOUNT_SETUP_KEY = 'account-setup'
export const SETUP_PERMISSION = 'company_settings:company:edit'

const SHORT_KEY = [ACCOUNT_SETUP_KEY, 'short']
const FULL_KEY = [ACCOUNT_SETUP_KEY, 'full']
// A pessoa resolve um passo pela tela e volta ao painel em segundos
const STALE_MS = 10_000

const isProgress = (data: unknown): data is SetupProgress => {
  const value = data as Partial<SetupProgress> | null | undefined
  return typeof value?.open === 'boolean' && typeof value?.done === 'number'
}

export function useAccountSetup({
  full = false,
  enabled = true,
}: {
  // Traz os passos também da conta que já encerrou a configuração
  full?: boolean
  enabled?: boolean
} = {}) {
  const queryClient = useQueryClient()
  const { hasPermission } = usePermissions()
  const allowed = hasPermission(SETUP_PERMISSION)

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: full ? FULL_KEY : SHORT_KEY,
    queryFn: async () => {
      const res = await getItem({
        route: '/account-setup',
        params: full ? { full: 'true' } : undefined,
      })
      return res.success && isProgress(res.data) ? res.data : null
    },
    enabled: enabled && allowed,
    // Sem a configuração aberta, não há o que conferir de novo
    staleTime: (query) =>
      query.state.data && !query.state.data.open ? Infinity : STALE_MS,
    // A conversa abre sempre com o que está gravado agora
    refetchOnMount: full ? 'always' : true,
    refetchInterval: false,
    refetchOnWindowFocus: false,
    retry: false,
  })

  // O progresso que a gravação devolveu. O que ela mudou aparece em outras
  // telas (setores, produtos, empresa, série), que buscam de novo
  const save = useCallback(
    (progress: SetupProgress) => {
      queryClient.setQueryData(FULL_KEY, progress)
      queryClient.setQueryData(
        SHORT_KEY,
        progress.closed
          ? { ...progress, done: 0, next: null, steps: null }
          : progress,
      )
      return queryClient.invalidateQueries({
        predicate: ({ queryKey }) =>
          !(
            queryKey[0] === ACCOUNT_SETUP_KEY &&
            (queryKey[1] === 'short' || queryKey[1] === 'full')
          ),
      })
    },
    [queryClient],
  )

  // A pessoa trocou de tela: o que ela fez lá pode ter terminado um passo
  const refresh = useCallback(
    () =>
      queryClient.refetchQueries({
        queryKey: [ACCOUNT_SETUP_KEY],
        type: 'active',
        stale: true,
      }),
    [queryClient],
  )

  return {
    setup: data ?? null,
    allowed,
    isLoading,
    isFetching,
    refetch,
    refresh,
    save,
  }
}
