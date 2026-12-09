// O sino da novidade (desenho do Maicol, 09/12/2026): o círculo verde com o
// sino que balança de vez em quando e três ondas saindo dele. Aparece no
// painel do login (lg), no aviso do login no celular (md) e na faixa do
// administrador (sm). Quem pediu menos movimento vê o sino parado.

import { IconBell } from '@tabler/icons-react'

import { cn } from '@/lib/utils'

const SIZES = {
  lg: {
    box: 'size-24',
    glow: 'shadow-[0_0_56px_rgb(56_207_143/0.45)]',
    icon: 44,
    stroke: 1.75,
    dot: 'right-[4px] top-[3px] size-2.5 ring-[3px]',
  },
  md: {
    box: 'size-12',
    glow: 'shadow-[0_0_24px_rgb(56_207_143/0.4)]',
    icon: 24,
    stroke: 2,
    dot: 'right-px top-px size-1.5 ring-[1.5px]',
  },
  sm: {
    box: 'size-9',
    glow: 'shadow-[0_0_16px_rgb(56_207_143/0.4)]',
    icon: 18,
    stroke: 2,
    dot: 'right-0 top-0 size-1.5 ring-[1.5px]',
  },
} as const

export function UpdateBell({
  size = 'md',
  className,
}: {
  size?: keyof typeof SIZES
  className?: string
}) {
  const s = SIZES[size]
  return (
    <span
      aria-hidden
      className={cn(
        'relative grid shrink-0 place-items-center',
        s.box,
        className,
      )}
    >
      {[0, 1, 2].map((delay) => (
        <span
          key={delay}
          className="absolute inset-0 animate-ripple rounded-full border border-[#38cf8f]/50 motion-reduce:hidden"
          style={{ animationDelay: `${delay}s` }}
        />
      ))}
      <span
        className={cn(
          'relative grid size-full place-items-center rounded-full bg-gradient-to-br from-[#38cf8f] to-[#099260] ring-1 ring-white/25',
          s.glow,
        )}
      >
        <span className="relative origin-top animate-bell text-white motion-reduce:animate-none">
          <IconBell size={s.icon} stroke={s.stroke} className="block" />
          <span
            className={cn(
              'absolute rounded-full bg-[#ef4123] ring-[#21b178]',
              s.dot,
            )}
          />
        </span>
      </span>
    </span>
  )
}
