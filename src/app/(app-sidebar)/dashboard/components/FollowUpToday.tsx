'use client'

// O acompanhamento de hoje no início (CRM-3, 27/10/2026): quantos
// orçamentos pedem contato, quantos estão atrasados, quantas propostas
// vencem e quantas negociações estão sem próximo contato. Cada número leva
// ao foco certo da aba Aguardando. Mostra; quem age é a lista.

import Link from 'next/link'
import {
  IconCalendarEvent,
  IconAlarm,
  IconHourglassLow,
  IconMessageOff,
} from '@tabler/icons-react'

import { Button } from '@/components/ui/button'
import { useFollowUpSummary } from '@/hooks/queries/useFollowUp'
import { KpiCard, KpiGroupHeader } from './KpiCard'
import { cn } from '@/lib/utils'

const base = '/vendas/orcamentos?status=concluido'

export function FollowUpToday() {
  const { data, isLoading } = useFollowUpSummary()

  const items = [
    {
      label: 'Para retomar hoje',
      value: data?.due ?? 0,
      icon: IconCalendarEvent,
      href: `${base}&foco=retomar`,
      tone: 'brand',
    },
    {
      label: 'Atrasados',
      value: data?.overdue ?? 0,
      icon: IconAlarm,
      href: `${base}&foco=retomar`,
      tone: 'error',
    },
    {
      label: 'Propostas vencendo',
      value: data?.expiring ?? 0,
      icon: IconHourglassLow,
      href: `${base}&foco=vencendo`,
      tone: 'warning',
    },
    {
      label: 'Sem próximo contato',
      value: data?.noContact ?? 0,
      icon: IconMessageOff,
      href: `${base}&foco=sem-contato`,
      tone: 'warning',
    },
  ] as const

  // Um cartão por lista do dia, cada um levando à lista; o ícone acende
  // quando há atraso ou proposta vencendo (bento, 26/11/2026)
  return (
    <section aria-label="Acompanhamento de hoje" className="space-y-4">
      <KpiGroupHeader
        title="Acompanhamento de hoje"
        action={
          <Button asChild type="button" size="sm" variant="neutralOutline">
            <Link href={`${base}&foco=retomar`}>Ver a lista do dia</Link>
          </Button>
        }
      />
      <div className="grid grid-cols-2 gap-4">
        {items.map((item) => (
          <KpiCard
            key={item.label}
            label={item.label}
            value={String(item.value)}
            icon={item.icon}
            href={item.href}
            loading={isLoading}
            iconClassName={cn(
              item.value > 0 && item.tone === 'error' && 'text-error-600',
              item.value > 0 && item.tone === 'warning' && 'text-warning-600',
            )}
          />
        ))}
      </div>
    </section>
  )
}
