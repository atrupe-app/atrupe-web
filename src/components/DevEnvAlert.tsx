'use client'

import { IconCode, IconX } from '@tabler/icons-react'
import { Icon } from '@/components/ui/icon'
import { useState } from 'react'
import { Button } from './ui/button'

export function DevEnvAlert() {
  const [isVisible, setIsVisible] = useState(true)

  const isDevEnv = process.env.NEXT_PUBLIC_ENV === 'development'

  if (!isDevEnv || !isVisible) return null

  // Uma tira fina com uma etiqueta, em vez da faixa de 52 px: avisa sem
  // tomar a tela, e o texto passa no contraste (crítica do sistema,
  // 26/11/2026). Fica num landmark para os leitores de tela
  return (
    <aside
      aria-label="Ambiente de homologação"
      className="relative z-50 border-b border-warning-200 bg-warning-50"
    >
      <div className="relative flex h-7 items-center justify-center gap-2 px-10 text-xs">
        <Icon icon={IconCode} size="sm" className="text-warning-800" />
        <span className="type-eyebrow rounded bg-warning-800 px-1.5 py-px !text-white">
          Homologação
        </span>
        <span className="truncate text-warning-900">
          As alterações feitas aqui não vão para a produção.
        </span>
        <Button
          RightIcon={IconX}
          size="iconXs"
          variant="warningGhost"
          onClick={() => setIsVisible(false)}
          aria-label="Fechar aviso de homologação"
          className="absolute right-2 p-1"
        />
      </div>
    </aside>
  )
}
