'use client'

// O painel em bento grid (26/11/2026): cada indicador é um cartão próprio,
// e o grupo ("Resumo financeiro", "Resumo de vendas") vira o título acima
// dos cartões. O cartão de destaque (`hero`) ocupa duas linhas e leva o
// número grande e um micrográfico maior.

import Link from 'next/link'
import type { ReactNode } from 'react'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Icon } from '@/components/ui/icon'
import { MeterBar } from '@/components/common/charts/micro'
import { cn } from '@/lib/utils'
import type { Icon as TablerIcon } from '@tabler/icons-react'

type KpiCardProps = {
  label: string
  value: string
  detail?: string
  icon: TablerIcon
  hero?: boolean
  loading?: boolean
  /** Micrográfico ou detalhe extra, no pé do cartão */
  children?: ReactNode
  className?: string
  /** O cartão inteiro leva a esta tela */
  href?: string
  /** Cor do ícone (um alerta acende o ícone) */
  iconClassName?: string
}

export function KpiCard({
  label,
  value,
  detail,
  icon,
  hero,
  loading,
  children,
  className,
  href,
  iconClassName,
}: KpiCardProps) {
  const card = (
    <Card
      className={cn(
        'flex flex-col gap-3 p-5',
        hero && 'justify-between gap-5 p-6',
        className,
      )}
    >
      <div className="flex items-center gap-2">
        <Icon
          icon={icon}
          size="md"
          className={cn('text-gray-500', iconClassName)}
        />
        <p className="type-kpi-label truncate">{label}</p>
      </div>
      {loading ? (
        <div className="space-y-2">
          <Skeleton className={cn('w-32', hero ? 'h-9' : 'h-7')} />
          <Skeleton className="h-3 w-24" />
        </div>
      ) : (
        <div className="min-w-0">
          <p
            className={cn(
              'truncate',
              hero ? 'type-kpi-hero' : 'type-kpi-value',
            )}
          >
            {value}
          </p>
          {detail && (
            <p className="mt-1 truncate text-xs text-gray">{detail}</p>
          )}
        </div>
      )}
      {!loading && children ? <div className="mt-auto">{children}</div> : null}
    </Card>
  )
  return href ? (
    <Link
      href={href}
      // Elevação (Fluent): o cartão sobe no hover e afunda ao ser apertado
      className="block rounded-lg [&>*]:h-full [&>*]:transition-shadow [&>*]:duration-fast hover:[&>*]:shadow-md active:[&>*]:shadow-xs active:[&>*]:duration-faster focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:outline-none"
    >
      {card}
    </Link>
  ) : (
    card
  )
}

// Título do grupo de cartões, com a ação do grupo à direita
export function KpiGroupHeader({
  title,
  action,
}: {
  title: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="type-section-title">{title}</h2>
      {action}
    </div>
  )
}

// A fatia que o número do cartão é de um todo, numa barra fina com o
// percentual ao lado (27/11/2026): "quanto disso é isto". Sem todo, nada
type ShareTone = 'brand' | 'money' | 'neutral' | 'warning' | 'error'
export function KpiShare({
  value,
  total,
  tone,
  label,
}: {
  value: number
  total: number
  tone: ShareTone
  /** O que o percentual é, para a dica e o nome acessível */
  label: string
}) {
  if (!(total > 0)) return null
  const share = Math.round((Math.max(value, 0) / total) * 100)
  const text = `${share}% ${label}`
  return (
    <div className="flex items-center gap-2" title={text}>
      <MeterBar
        value={share}
        max={100}
        tone={tone}
        label={text}
        className="flex-1"
      />
      <span className="text-xs text-gray-600 tabular-nums">{share}%</span>
    </div>
  )
}
