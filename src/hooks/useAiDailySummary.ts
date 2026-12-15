// O resumo do dia do assistente (15/12/2026): o que pede atenção hoje,
// por consultas fixas, sem o modelo e sem gastar a cota. O número de avisos
// aparece no botão do assistente; a lista, na conversa vazia.
//
// As duas leituras vão pela rota /api/leitura (o getItem de _cruds), e não
// por server action: o botão está em toda tela, e a server action entraria
// na fila das ações da tela (B1, 03/12/2026).

import { useQuery } from '@tanstack/react-query'

import { getItem } from '@/actions/_cruds'
import type { AiDailySummary, AiValueSummary } from '@/types/ai-chat'

export const AI_DAILY_SUMMARY_KEY = ['ai-daily-summary']

export function useAiDailySummary(enabled: boolean) {
  return useQuery({
    queryKey: AI_DAILY_SUMMARY_KEY,
    queryFn: async () => {
      const res = await getItem({ route: '/ai/daily-summary' })
      return res.success ? (res.data as AiDailySummary) : null
    },
    enabled,
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
    retry: false,
  })
}

// O que o assistente fez pela empresa no mês (a linha da conversa vazia)
export function useAiValueSummary(enabled: boolean) {
  return useQuery({
    queryKey: ['ai-value-summary'],
    queryFn: async () => {
      const res = await getItem({ route: '/ai/value-summary' })
      return res.success ? (res.data as AiValueSummary) : null
    },
    enabled,
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
    retry: false,
  })
}
