'use client'

// O balão do assistente (29/12/2026): aparece ao lado do botão quando entra um
// aviso que pede ação e a pessoa ainda não viu. Sai sozinho depois de um
// tempo, para não cobrir a tela; o número no botão continua. Sem responder, o
// balão volta quando a pessoa abrir o sistema de novo ou quando entrar outro.

import { useEffect, useState } from 'react'
import { IconX } from '@tabler/icons-react'

import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import type { AiDailyItem } from '@/types/ai-chat'

const VISIBLE_MS = 20_000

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
  const [hidden, setHidden] = useState(false)
  // Com o ponteiro ou o foco no balão, ele espera
  const [held, setHeld] = useState(false)
  const signature = items.map((item) => `${item.key}:${item.count}`).join('|')

  useEffect(() => {
    setHidden(false)
  }, [signature])

  useEffect(() => {
    if (held || hidden) return
    const timer = window.setTimeout(() => setHidden(true), VISIBLE_MS)
    return () => window.clearTimeout(timer)
  }, [held, hidden, signature])

  if (hidden) return null

  const [first] = items
  const others = items.length - 1

  return (
    <div
      role="status"
      className="absolute bottom-0 right-full mr-3 w-72 rounded-xl border border-gray-200 bg-white p-3 shadow-xl animate-in fade-in-0 slide-in-from-right-2 dark:bg-surface-raised max-sm:w-60"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-gray-800">{first.title}</p>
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
        </div>
        <Button
          type="button"
          size="iconXs"
          variant="neutralGhost"
          aria-label="Fechar o aviso"
          onClick={onClose}
        >
          <Icon icon={IconX} size="sm" />
        </Button>
      </div>
      <Button type="button" size="sm" className="mt-2" onClick={onOpen}>
        Ver no assistente
      </Button>
    </div>
  )
}
