'use client'

// Compor a etapa como o item pronto do legado: um botão por tipo de recurso.
// É o que a pessoa procura ("onde ponho a máquina, o material, a mão de
// obra?"), em vez de um "Nova linha" genérico.

// UI
import { Button } from '@/components/ui/button'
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
  resourceKindIcon,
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
      <span className="text-sm text-gray-500">Acrescentar</span>
      {kinds.map((kind) => {
        const reason = disabled[kind]
        const button = (
          <Button
            key={kind}
            type="button"
            variant="neutralGhost"
            // Os ícones coloridos de cada tipo, um pouco maiores (Maicol,
            // 30/12/2026): é por eles que a pessoa acha onde acrescentar
            className="h-10 gap-2 px-3 text-sm [&_svg]:size-6"
            LeftIcon={resourceKindIcon[kind]}
            disabled={!!reason}
            aria-describedby={reason ? `kind-${kind}-reason` : undefined}
            onClick={() => onPick(kind)}
          >
            {resourceKindObj[kind]}
          </Button>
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
