'use client'

// "+ Acrescentar a este item" com um clique (rodada de layout de 24/11/2026,
// item 5): como no legado, uma barra sempre visível embaixo do item aberto,
// com um botão por setor que tem processo ativo, na cor do setor. O clique
// abre o acréscimo já no setor;
// com um processo só no setor, ele já vem escolhido.

import type { CSSProperties } from 'react'
import { useQuery } from '@tanstack/react-query'

// UI
import { Skeleton } from '@/components/ui/skeleton'
import { SectorIcon } from '@/components/common/SectorIcon'

// Actions / Hooks / Libs
import { getActiveProcesses } from '@/actions/processes'
import { useSectorColor } from '@/hooks/useSectorColor'
import { sectorEdge, sectorTint } from '@/lib/sector-color'
import { cn } from '@/lib/utils'

export type AddPick =
  | { mode: 'process'; sector: string }
  | { mode: 'catalog' }
  | { mode: 'loose' }

// Os setores que têm processo ativo e completo: são os que o clique serve.
// A mesma consulta do AddToItem (fica em cache entre os dois)
export function useProcessSectors() {
  const { data, isLoading } = useQuery({
    queryKey: ['process-list', 'ativos'],
    queryFn: () => getActiveProcesses(),
  })
  const processes = (data?.data || []).filter(
    (process) => process.active && !process.incomplete,
  )
  const sectors = Array.from(
    new Set(processes.map((process) => process.sector).filter(Boolean)),
  ).sort((a, b) => a.localeCompare(b, 'pt-BR'))
  return { sectors, processes, isLoading }
}

export function SectorAddBar({
  active,
  disabled,
  onPick,
}: {
  // O que está aberto agora, para o botão ficar marcado
  active?: AddPick | null
  disabled?: boolean
  onPick: (pick: AddPick) => void
}) {
  const colorOf = useSectorColor()
  const { sectors, isLoading } = useProcessSectors()

  // Outro produto ou o terceirizado entram pelo ícone da linha do item
  // (Maicol, 26/12/2026): aqui ficam só as etapas por setor, quando há
  if (!isLoading && !sectors.length) return null

  return (
    <div
      role="group"
      aria-label="Acrescentar a este item"
      className="flex flex-wrap items-center gap-2"
    >
      <span className="mr-1 text-sm text-gray-500">Acrescentar</span>
      {isLoading &&
        Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="h-8 w-24 rounded-full" />
        ))}
      {sectors.map((sector) => {
        const color = colorOf(sector)
        const pressed = active?.mode === 'process' && active.sector === sector
        return (
          <button
            key={sector}
            type="button"
            disabled={disabled}
            aria-pressed={pressed}
            aria-label={`Acrescentar etapa de ${sector}`}
            title={`Acrescentar etapa de ${sector}`}
            onClick={() => onPick({ mode: 'process', sector })}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-full border pl-2.5 pr-3 text-sm font-medium transition-shadow',
              'text-[color:color-mix(in_srgb,var(--sector-color)_78%,black)] dark:text-[color:color-mix(in_srgb,var(--sector-color)_55%,white)]',
              'hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1',
              'disabled:cursor-not-allowed disabled:opacity-50',
              pressed && 'ring-2 ring-offset-1',
            )}
            style={
              {
                '--sector-color': color,
                '--tw-ring-color': color,
                backgroundColor: sectorTint(color),
                borderColor: sectorEdge(color),
              } as CSSProperties
            }
          >
            {/* Só o ícone: a pílula já tem a borda e o fundo do setor, e a
                caixa do ícone dentro dela fazia borda dupla */}
            <SectorIcon name={sector} size="md" bare aria-hidden="true" />
            {sector}
          </button>
        )
      })}
    </div>
  )
}
