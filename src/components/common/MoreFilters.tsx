'use client'

// "Mais filtros" (Maicol, 22/12/2026): nas faixas com filtros demais para uma
// linha, ficam à vista só os mais usados e a busca; os outros entram aqui.
// Cada filtro vale na hora em que é escolhido, como fora do botão, por isso
// não há "Aplicar". Com algum filtro de dentro em uso, o botão mostra quantos
// são, para ninguém ficar com a lista filtrada sem perceber.

import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { IconAdjustmentsHorizontal } from '@tabler/icons-react'

export function MoreFilters({
  activeCount = 0,
  onClear,
  children,
}: {
  /** Quantos filtros de dentro estão em uso */
  activeCount?: number
  /** Volta os filtros de dentro para "Todos" */
  onClear?: () => void
  children: ReactNode
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="neutralOutline"
          LeftIcon={IconAdjustmentsHorizontal}
          className="h-[var(--campo-h)] w-full shrink-0 self-end sm:w-auto"
        >
          Mais filtros
          {activeCount > 0 ? <span>({activeCount})</span> : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[300px] space-y-3">
        <p className="text-sm font-semibold text-gray-900">Mais filtros</p>
        {/* Dentro da janela cada filtro ocupa a largura toda, um embaixo do
            outro, qualquer que seja a largura que ele tem na faixa */}
        <div className="flex flex-col gap-3 [&>*]:!w-full [&>*]:!max-w-none [&>*]:!flex-none">
          {children}
        </div>
        {onClear && activeCount > 0 ? (
          <div className="flex justify-end pt-1">
            <Button
              type="button"
              variant="neutralGhost"
              size="sm"
              onClick={onClear}
            >
              Limpar estes filtros
            </Button>
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  )
}
