'use client'

// O nome do setor na cor dele (rodada de layout de 24/11/2026, item 1): o
// mesmo fundo claro e a mesma borda do SectorIcon, para que o setor se
// reconheça pela cor e não por um chip cinza igual aos outros.

import type { CSSProperties } from 'react'

import { Badge, type BadgeProps } from '@/components/ui/badge'
import { useSectorColor } from '@/hooks/useSectorColor'
import { sectorEdge, sectorTint } from '@/lib/sector-color'
import { cn } from '@/lib/utils'

export type SectorBadgeProps = Omit<BadgeProps, 'variant'> & {
  name: string
  sectorId?: string | null
  icon?: string | null
}

export function SectorBadge({
  name,
  sectorId,
  icon,
  className,
  style,
  children,
  ...rest
}: SectorBadgeProps) {
  const colorOf = useSectorColor()
  const color = colorOf({ id: sectorId, name, icon })
  const colorStyle = {
    '--sector-color': color,
    backgroundColor: sectorTint(color),
    borderColor: sectorEdge(color),
  } as CSSProperties

  return (
    <Badge
      variant="neutralLight"
      // O texto escurece um pouco com preto, para passar de 4,5:1 também
      // sobre o cabeçalho tingido da etapa; no escuro, clareia com branco.
      // O fundo e a borda seguem a cor
      className={cn(
        'border text-[color:color-mix(in_srgb,var(--sector-color)_78%,black)] dark:text-[color:color-mix(in_srgb,var(--sector-color)_55%,white)]',
        className,
      )}
      style={{ ...colorStyle, ...style }}
      {...rest}
    >
      {children ?? name}
    </Badge>
  )
}
