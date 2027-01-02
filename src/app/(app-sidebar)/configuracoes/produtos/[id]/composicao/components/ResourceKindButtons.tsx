'use client'

// Compor a etapa como o item pronto do legado: um botão por tipo de recurso.
// É o que a pessoa procura ("onde ponho a máquina, o material, a mão de
// obra?"), em vez de um "Nova linha" genérico.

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
}: {
  onPick: (kind: ResourceKind) => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-sm text-gray-500">Acrescentar</span>
      {kinds.map((kind) => {
        // Botão com contorno, da altura dos campos, com o quadrado colorido
        // do tipo (escolha do Maicol entre três desenhos, 30/12/2026). É um
        // botão próprio, e não o Button: o Button força o tamanho de todo svg
        // de dentro, e o desenho branco estourava o quadrado
        return (
          <button
            key={kind}
            type="button"
            className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded border border-gray-300 bg-white pl-1.5 pr-3.5 text-sm font-medium text-gray-800 ring-offset-white transition-colors duration-fast hover:border-gray-400 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-1"
            onClick={() => onPick(kind)}
          >
            <ResourceKindSwatch kind={kind} size="xl" />
            {resourceKindObj[kind]}
          </button>
        )
      })}
    </div>
  )
}
