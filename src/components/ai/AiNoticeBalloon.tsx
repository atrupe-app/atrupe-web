'use client'

// O balão do assistente (29/12/2026): aparece ao lado do botão quando entra um
// aviso que pede ação e a pessoa ainda não viu. Sai sozinho depois de um
// tempo, para não cobrir a tela; o número no botão continua. Sem responder, o
// balão volta quando a pessoa abrir o sistema de novo ou quando entrar outro.

import { Button } from '@/components/ui/button'
import type { AiDailyItem } from '@/types/ai-chat'
import { AssistantBalloon } from './AssistantBalloon'

export function AiNoticeBalloon({
  items,
  onOpen,
  onClose,
}: {
  // Só os novos, do mais importante para o menos
  items: AiDailyItem[]
  onOpen: () => void
  onClose: () => void
}) {
  const [first] = items
  const others = items.length - 1

  return (
    <AssistantBalloon
      signature={items.map((item) => `${item.key}:${item.count}`).join('|')}
      title={first.title}
      onClose={onClose}
      actions={
        <Button type="button" size="sm" onClick={onOpen}>
          Ver no assistente
        </Button>
      }
    >
      {first.detail && (
        <p className="mt-0.5 text-xs text-gray-500">{first.detail}</p>
      )}
      {others > 0 && (
        <p className="mt-0.5 text-xs text-gray-500">
          {others === 1
            ? 'E mais 1 aviso novo.'
            : `E mais ${others} avisos novos.`}
        </p>
      )}
    </AssistantBalloon>
  )
}
