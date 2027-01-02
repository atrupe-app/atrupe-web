'use client'

// O balão ao lado do botão do assistente. Sai sozinho depois de um tempo, para
// não cobrir a tela, e espera enquanto o ponteiro ou o foco está nele.

import { useEffect, useState, type ReactNode } from 'react'
import { IconX } from '@tabler/icons-react'

import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'

const VISIBLE_MS = 20_000

export function AssistantBalloon({
  signature,
  title,
  onClose,
  actions,
  children,
}: {
  // Mudou o conteúdo: o balão que tinha saído volta
  signature: string
  title: string
  onClose: () => void
  actions: ReactNode
  children?: ReactNode
}) {
  const [hidden, setHidden] = useState(false)
  // Com o ponteiro ou o foco no balão, ele espera
  const [held, setHeld] = useState(false)

  useEffect(() => {
    setHidden(false)
  }, [signature])

  useEffect(() => {
    if (held || hidden) return
    const timer = window.setTimeout(() => setHidden(true), VISIBLE_MS)
    return () => window.clearTimeout(timer)
  }, [held, hidden, signature])

  if (hidden) return null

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
          <p className="text-sm font-semibold text-gray-800">{title}</p>
          {children}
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
      <div className="mt-2 flex gap-1">{actions}</div>
    </div>
  )
}
