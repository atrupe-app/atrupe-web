// A barra de composição (Maicol, 24 e 25/12/2026): do que um preço é feito,
// numa faixa só, com a legenda embaixo. O mesmo desenho do quadro "Editar
// precificação" e dos relatórios: nasceu na seção Precificação do patrimônio

// Libs
import { cn } from '@/lib/utils'

export type CompositionBarPart = {
  label: string
  // Em pontos percentuais do todo (59,0 = 59 %)
  percent: number
  // A classe de cor de fundo (bg-warning-500, bg-success-500…)
  color: string
}

interface Props {
  parts: CompositionBarPart[]
  className?: string
}

const percentText = (value: number) => `${value.toFixed(1).replace('.', ',')}%`

export function CompositionBar({ parts, className }: Props) {
  const shown = parts.filter((part) => part.percent > 0)
  if (!shown.length) return null

  return (
    <div className={cn('space-y-3', className)}>
      <div
        role="img"
        aria-label={shown
          .map((part) => `${part.label} ${percentText(part.percent)}`)
          .join(', ')}
        className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full"
      >
        {shown.map((part) => (
          <span
            key={part.label}
            className={cn('h-full', part.color)}
            style={{ width: `${part.percent}%` }}
          />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {shown.map((part) => (
          <li key={part.label} className="flex items-center gap-1.5">
            <span
              aria-hidden
              className={cn('h-2.5 w-2.5 rounded-sm', part.color)}
            />
            <span className="text-gray-700">{part.label}</span>
            <span className="font-medium tabular-nums text-gray-900">
              {percentText(part.percent)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
