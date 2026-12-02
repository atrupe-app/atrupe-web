'use client'

// Ícones duotone (26/11/2026): uma categoria nova do design system, ao lado
// dos ícones de traço (Tabler). Biblioteca: Phosphor Icons (MIT), peso
// "duotone". Onde usar:
// - navegação: os módulos do menu lateral (tom `neutral`, `brand` no ativo)
// - ilustração: estados vazios, hubs, destaques (tamanhos `xl` a `3xl`)
// Nas ações, nos campos e nas tabelas continuam os ícones de traço.
//
// O Phosphor desenha o duotone como uma camada de fundo a 20% da cor do
// traço; aqui a camada ganha cor própria (`.duo-icon` em globals.css), para
// o traço e o fundo seguirem os papéis de cor da marca.

import type { Icon as PhosphorIcon } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'

export type DuoIconComponent = PhosphorIcon

const SIZE = {
  sm: 16,
  md: 20,
  lg: 24,
  xl: 32,
  '2xl': 48,
  '3xl': 64,
  '4xl': 96,
} as const

export type DuoTone = 'neutral' | 'brand' | 'money' | 'warning' | 'error'

// Classes escritas por extenso: o Tailwind só gera a regra (camada
// components) de uma classe que encontra literal no código
const TONE_CLASS: Record<DuoTone, string> = {
  neutral: 'duo-neutral',
  brand: 'duo-brand',
  money: 'duo-money',
  warning: 'duo-warning',
  error: 'duo-error',
}

type DuoIconProps = {
  icon: DuoIconComponent
  size?: keyof typeof SIZE
  tone?: DuoTone
  className?: string
  /** Sem rótulo o ícone é decorativo (aria-hidden) */
  label?: string
}

export function DuoIcon({
  icon: Icon,
  size = 'md',
  tone = 'neutral',
  className,
  label,
}: DuoIconProps) {
  return (
    <Icon
      weight="duotone"
      size={SIZE[size]}
      className={cn('duo-icon shrink-0', TONE_CLASS[tone], className)}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? 'img' : undefined}
    />
  )
}
