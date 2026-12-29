// As barrinhas dos meses (25/12/2026): a linha do tempo de um valor, do mês
// mais antigo ao mais novo, para caber dentro de uma linha de tabela. O
// último mês vem no tom do custo; mês sem valor fica só com a base

import { cn } from '@/lib/utils'

interface Props {
  values: number[]
  label: string
  className?: string
}

export function MonthBars({ values, label, className }: Props) {
  const max = Math.max(...values, 0)
  if (!max) return null
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={cn('flex h-5 items-end gap-0.5', className)}
    >
      {values.map((value, index) => (
        <span
          key={index}
          className={cn(
            'w-1.5 rounded-sm',
            index === values.length - 1 ? 'bg-warning-500' : 'bg-gray-300',
          )}
          style={{ height: `${Math.max(8, (value / max) * 100)}%` }}
        />
      ))}
    </span>
  )
}
