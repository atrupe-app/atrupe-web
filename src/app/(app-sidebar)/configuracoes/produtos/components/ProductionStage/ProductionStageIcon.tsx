import { cn } from '@/lib/utils'
import { sectorIcons } from '@/consts/sectors'
import { IconQuestionMark } from '@tabler/icons-react'

// O ícone do setor na lista de etapas: um círculo só, do tamanho do desenho
// (Maicol, 29/12/2026). Antes havia um botão quadrado dentro de um círculo
// maior, e o desenho parecia menor que o ícone.
export function ProductionStageIcon({
  icon,
  isActive = false,
}: {
  icon?: string

  isActive?: boolean
}) {
  const Icon = sectorIcons[icon ?? '']?.icon || IconQuestionMark
  return (
    <div
      className={cn(
        'flex size-8 shrink-0 items-center justify-center rounded-full bg-gray-200 text-gray-700',
        isActive === true && 'bg-green-200 text-success-700',
      )}
    >
      <Icon aria-hidden size={18} stroke={2} />
    </div>
  )
}
