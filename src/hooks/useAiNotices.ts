// O que a pessoa faz com os avisos do assistente (29/12/2026): visto,
// "Resolvido", "Lembrar amanhã", "Desfazer" e o resumo da manhã por e-mail. A
// tela muda na hora e a API guarda; só vale para a própria pessoa.

import { useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'

import { markAiNotices, setAiMorningEmail } from '@/actions/ai-chat'
import { AI_DAILY_SUMMARY_KEY } from '@/hooks/useAiDailySummary'
import type {
  AiDailyItem,
  AiDailySummary,
  AiNoticeAction,
} from '@/types/ai-chat'

const apply = (
  summary: AiDailySummary,
  action: AiNoticeAction,
  keys: Set<string>,
): AiDailySummary => {
  // O "Desfazer" espera a API: só ela tem o aviso de volta
  if (action === 'reopen') return summary
  const items =
    action === 'seen'
      ? summary.items.map((item) =>
          keys.has(item.key) ? { ...item, isNew: false } : item,
        )
      : summary.items.filter((item) => !keys.has(item.key))
  return {
    ...summary,
    items,
    attention: items.filter((item) => item.tone === 'attention').length,
  }
}

export function useAiNotices() {
  const queryClient = useQueryClient()

  const change = useCallback(
    async (update: (summary: AiDailySummary) => AiDailySummary) => {
      // Uma leitura a caminho traria o aviso de volta
      await queryClient.cancelQueries({ queryKey: AI_DAILY_SUMMARY_KEY })
      queryClient.setQueryData<AiDailySummary | null>(
        AI_DAILY_SUMMARY_KEY,
        (current) => (current ? update(current) : current),
      )
    },
    [queryClient],
  )

  const reload = useCallback(
    () => queryClient.invalidateQueries({ queryKey: AI_DAILY_SUMMARY_KEY }),
    [queryClient],
  )

  const mark = useCallback(
    async (action: AiNoticeAction, items: AiDailyItem[]) => {
      const keys = new Set(items.map((item) => item.key))
      await change((summary) => apply(summary, action, keys))
      const res = await markAiNotices(
        action,
        items.map(({ key, refs }) => ({ key, refs })),
      )
      // O "visto" que falhou fica como está: reler traria o balão de volta, e
      // com ele outra tentativa, sem fim
      if (action === 'reopen' || (!res.success && action !== 'seen')) {
        await reload()
      }
      return res
    },
    [change, reload],
  )

  const setMorningEmail = useCallback(
    async (enabled: boolean) => {
      await change((summary) => ({ ...summary, morningEmail: enabled }))
      const res = await setAiMorningEmail(enabled)
      if (!res.success) await reload()
      return res
    },
    [change, reload],
  )

  return { mark, setMorningEmail }
}
