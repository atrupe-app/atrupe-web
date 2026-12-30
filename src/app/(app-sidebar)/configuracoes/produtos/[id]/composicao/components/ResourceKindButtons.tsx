'use client'

// Compor a etapa como o item pronto do legado: um botão por tipo de recurso.
// É o que a pessoa procura ("onde ponho a máquina, o material, a mão de
// obra?"), em vez de um "Nova linha" genérico.

// UI
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

// Types
import type { ResourceKind } from '../../../processos/types'

// Hooks / Store / Consts
import { resourceKindObj } from '@/consts/processes'

// Icons: o vocabulário único dos tipos de recurso (design.md §6.10)
import {
  RESOURCE_KIND_ORDER,
  ResourceKindSwatch,
} from '@/components/common/ResourceKindIcon'

const kinds = RESOURCE_KIND_ORDER

export function ResourceKindButtons({
  onPick,
  disabled = {},
}: {
  onPick: (kind: ResourceKind) => void
  // O tipo que a etapa não oferece, com o motivo no tooltip: a mão de obra
  // de um setor que vende por equipamento (29/09/2026, "como este setor
  // vende"). Botão desabilitado explica; não some
  disabled?: Partial<{ [key in ResourceKind]: string }>
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-sm text-gray-500">Acrescentar</span>
      {kinds.map((kind) => {
        const reason = disabled[kind]
        // Botão com contorno, da altura dos campos, com o quadrado colorido
        // do tipo (escolha do Maicol entre três desenhos, 30/12/2026). É um
        // botão próprio, e não o Button: o Button força o tamanho de todo svg
        // de dentro, e o desenho branco estourava o quadrado
        const button = (
          <button
            key={kind}
            type="button"
            className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded border border-gray-300 bg-white pl-1.5 pr-3.5 text-sm font-medium text-gray-800 ring-offset-white transition-colors duration-fast hover:border-gray-400 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50"
            disabled={!!reason}
            aria-describedby={reason ? `kind-${kind}-reason` : undefined}
            onClick={() => onPick(kind)}
          >
            <ResourceKindSwatch kind={kind} size="xl" />
            {resourceKindObj[kind]}
          </button>
        )
        if (!reason) return button
        return (
          <Tooltip key={kind}>
            {/* O botão desabilitado não recebe eventos: o span leva o tooltip */}
            <TooltipTrigger asChild>
              <span tabIndex={0} className="inline-flex">
                {button}
              </span>
            </TooltipTrigger>
            <TooltipContent className="max-w-xs">
              <p id={`kind-${kind}-reason`}>{reason}</p>
            </TooltipContent>
          </Tooltip>
        )
      })}
    </div>
  )
}
