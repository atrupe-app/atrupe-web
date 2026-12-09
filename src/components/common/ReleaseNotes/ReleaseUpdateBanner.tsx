'use client'

// A faixa da atualização disponível (09/12/2026): no topo, para o
// administrador, no formato da faixa da mensalidade atrasada, enquanto a
// empresa não aceita. O botão abre a caixa de aceite; fechar a caixa não
// tira a faixa.

import { IconArrowNarrowRight } from '@tabler/icons-react'

import { Button } from '@/components/ui/button'

import { UpdateBell } from './UpdateBell'

export function ReleaseUpdateBanner({
  entersBeta,
  onOpen,
}: {
  entersBeta: boolean
  onOpen: () => void
}) {
  return (
    <div className="z-50 overflow-hidden border-b border-brand-200 bg-brand-50">
      <div className="flex flex-wrap items-center justify-center gap-4 px-4 py-3">
        <UpdateBell size="sm" />
        {/* No celular o texto quebra e fica centrado; no computador, numa
            linha ao lado do sino */}
        <div className="flex min-w-0 flex-col text-center sm:text-left">
          <span className="text-sm font-semibold text-brand-700">
            Atualização disponível
          </span>
          <span className="text-sm text-gray">
            {entersBeta
              ? 'Novos recursos e melhorias esperam pela sua empresa no beta do Atrupe.'
              : 'Uma atualização do Atrupe espera o aceite do administrador.'}
          </span>
        </div>
        <Button
          type="button"
          size="md"
          RightIcon={IconArrowNarrowRight}
          onClick={onOpen}
        >
          Ver a atualização
        </Button>
      </div>
    </div>
  )
}
