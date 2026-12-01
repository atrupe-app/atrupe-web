'use client'

import Link from 'next/link'

import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { ICON_SIZE } from '@/components/ui/icon'

import { IconChevronRight } from '@tabler/icons-react'

// As cores de cada situação: o texto, a barra e o risco do cartão vazio
const TONES = {
  success: { text: 'text-success-700', bar: 'bg-success-600' },
  info: { text: 'text-blue-700', bar: 'bg-blue-600' },
  warning: { text: 'text-warning-700', bar: 'bg-warning-500' },
  danger: { text: 'text-error-700', bar: 'bg-error-600' },
  neutral: { text: 'text-gray-700', bar: 'bg-gray-600' },
} as const

export type StatTone = keyof typeof TONES

// Cada faixa da barra um pouco mais clara que a anterior
const OPACITY = ['opacity-100', 'opacity-75', 'opacity-55', 'opacity-40']

interface StatCardProps {
  title: string
  value: string
  detail?: React.ReactNode
  tone: StatTone
  /** As partes da barra (ex.: por forma de pagamento), da maior à menor */
  segments?: { label: string; amount: number }[]
  /** Os atalhos do rodapé; sem `href` é só o texto */
  links?: { label: string; href?: string }[]
  isLoading?: boolean
}

/**
 * O cartão de resumo do painel (Maicol, 01/12/2026): o valor na cor da
 * situação, uma linha de detalhe, a barra em faixas e os atalhos. Zerado, a
 * barra fica riscada e os atalhos apagados.
 */
export function StatCard({
  title,
  value,
  detail,
  tone,
  segments = [],
  links = [],
  isLoading,
}: StatCardProps) {
  const colors = TONES[tone]
  const parts = segments.filter((segment) => segment.amount > 0)
  const total = parts.reduce((sum, segment) => sum + segment.amount, 0)
  // Até quatro faixas: da quarta em diante, tudo junto
  const shown =
    parts.length > 4
      ? [
          ...parts.slice(0, 3),
          {
            label: 'Outras',
            amount: parts.slice(3).reduce((sum, part) => sum + part.amount, 0),
          },
        ]
      : parts
  const empty = total <= 0

  if (isLoading) {
    return (
      <Card className="space-y-3 p-5">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-4 w-24" />
      </Card>
    )
  }

  return (
    <Card className="flex flex-col p-5">
      <p className="text-sm font-medium text-gray-900">{title}</p>
      <p className={cn('mt-2 text-2xl font-semibold', colors.text)}>{value}</p>
      <p className="mt-1 min-h-4 text-xs text-gray">{detail}</p>

      <div
        className={cn(
          'mt-4 flex h-3 w-full overflow-hidden rounded',
          empty && 'bg-gray-100',
        )}
        title={shown
          .map((segment) => segment.label)
          .filter(Boolean)
          .join(' · ')}
      >
        {shown.map((segment, index) => (
          <div
            key={segment.label}
            className={cn('h-full', colors.bar, OPACITY[index])}
            style={{ width: `${(segment.amount / total) * 100}%` }}
          />
        ))}
      </div>

      <div className="mt-3 space-y-1.5">
        {links.map((link) => {
          const className = cn(
            'flex items-center justify-between text-sm font-medium',
            empty ? 'text-gray-300' : colors.text,
          )
          return link.href && !empty ? (
            <Link
              key={link.label}
              href={link.href}
              className={cn(className, 'hover:opacity-80')}
            >
              <span>{link.label}</span>
              <IconChevronRight size={ICON_SIZE.sm} />
            </Link>
          ) : (
            <p key={link.label} className={className}>
              <span>{link.label}</span>
            </p>
          )
        })}
      </div>
    </Card>
  )
}
