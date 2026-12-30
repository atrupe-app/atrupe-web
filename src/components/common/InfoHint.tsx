'use client'

// O (i) ao lado de um título ou campo: ao clicar, abre a explicação de para
// que serve e como funciona (decisão de 18/11/2026). Substitui os textos
// explicativos que ficavam sempre à vista e pesavam a tela. O (!) laranja
// (RiskHint) continua sendo só para a opção que abre uma brecha.
//
// Fica à vista, fora do (i): aviso e erro (o que bloqueia diz o caminho),
// valor calculado ou em uso, estado da tela e as confirmações dos diálogos.
//
// Fechar (Maicol, 30/12/2026, vale para todo o sistema): a caixa só fechava
// com um clique fora e ficava solta na tela, sem dar para ver de onde era.
// Agora ela fecha sozinha quando o mouse se afasta da bolinha e da caixa, com
// uma folga em volta, e também ao clicar sobre a própria caixa. No toque
// (celular) não há mouse: continua fechando ao tocar fora.

import { useEffect, useRef, useState } from 'react'

import { IconInfoCircle } from '@tabler/icons-react'

import { Icon } from '@/components/ui/icon'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

// A folga, em px, em volta da bolinha e da caixa antes de fechar
const AWAY_MARGIN = 56

const isAway = (rect: DOMRect | undefined, x: number, y: number) =>
  !rect ||
  x < rect.left - AWAY_MARGIN ||
  x > rect.right + AWAY_MARGIN ||
  y < rect.top - AWAY_MARGIN ||
  y > rect.bottom + AWAY_MARGIN

export function InfoHint({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      const { clientX: x, clientY: y } = event
      if (
        isAway(triggerRef.current?.getBoundingClientRect(), x, y) &&
        isAway(contentRef.current?.getBoundingClientRect(), x, y)
      ) {
        setOpen(false)
      }
    }
    document.addEventListener('pointermove', onMove)
    return () => document.removeEventListener('pointermove', onMove)
  }, [open])

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          ref={triggerRef}
          type="button"
          aria-label={`Sobre: ${title}`}
          className="inline-flex shrink-0 items-center justify-center rounded-full max-sm:-m-2 max-sm:p-2 align-middle text-gray-400 hover:text-brand-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
        >
          <Icon icon={IconInfoCircle} size="sm" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        ref={contentRef}
        onClick={() => setOpen(false)}
        className="w-80 max-w-[calc(100vw-2rem)] cursor-default space-y-2 text-sm text-gray-700"
      >
        <p className="font-semibold text-gray-900">{title}</p>
        {children}
      </PopoverContent>
    </Popover>
  )
}
