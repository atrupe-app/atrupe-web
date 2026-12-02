'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

import { getDashboardAttention } from '@/actions/dashboard'
import type { DashboardAttention } from '@/actions/dashboard'
import { countLabel } from './count-label'

type Item = DashboardAttention['items'][number]

const SEVERITY = {
  high: 'bg-error-50 text-error-700',
  medium: 'bg-warning-50 text-warning-700',
  low: 'bg-gray-100 text-gray-700',
} as const

// O texto de cada item, o detalhe e para onde o clique leva
function describe(item: Item): {
  label: string
  detail: string | null
  href: string
} {
  switch (item.key) {
    case 'receivables_overdue':
      return {
        label: 'Parcelas a receber vencidas',
        detail: item.detail
          ? countLabel(Number(item.detail), 'cliente', 'clientes')
          : null,
        href: '/financeiro/fluxo-financeiro',
      }
    case 'payables_overdue':
      return {
        label: 'Contas a pagar vencidas',
        detail: item.detail
          ? `a mais antiga há ${countLabel(Number(item.detail), 'dia', 'dias')}`
          : null,
        href: '/financeiro/fluxo-financeiro',
      }
    case 'canceled_sale_received':
      return {
        label: 'Vendas canceladas com valor já recebido',
        detail: 'últimos 60 dias',
        href: '/vendas/ordens-de-servico',
      }
    case 'delivered_unpaid':
      return {
        label: 'Vendas entregues sem nenhum recebimento',
        detail: 'últimos 60 dias',
        href: '/vendas/ordens-de-servico',
      }
    case 'deliveries_late':
      return {
        label: 'Entregas atrasadas',
        detail: null,
        href: '/producao/agenda-de-entrega',
      }
    case 'quotations_expired':
      return {
        label: 'Orçamentos com a validade vencida',
        detail: 'últimos 60 dias',
        href: '/vendas/orcamentos',
      }
    default:
      return { label: item.key, detail: null, href: '/dashboard' }
  }
}

/**
 * "Pede atenção" (Maicol, 01/12/2026): só o que foge do normal, com a
 * quantidade e o clique para a lista. O que está zerado não aparece; cada
 * pessoa vê os itens da área dela.
 */
export function Attention({ className }: { className?: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-attention'],
    queryFn: () => getDashboardAttention(),
  })

  if (!isLoading && !data) return null
  const items = data?.items ?? []

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>Pede atenção</CardTitle>
      </CardHeader>
      <CardContent className="p-6 pt-2">
        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-full" />
          </div>
        ) : !items.length ? (
          <p className="py-6 text-center text-sm text-gray">
            Nada fora do normal por aqui.
          </p>
        ) : (
          <ul className="divide-y divide-gray-200">
            {items.map((item) => {
              const { label, detail, href } = describe(item)
              return (
                <li key={item.key}>
                  <Link
                    href={href}
                    className="flex items-center justify-between gap-3 py-3 text-sm hover:opacity-80"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span
                        className={cn(
                          'inline-flex h-6 min-w-7 items-center justify-center rounded-md px-1.5 text-xs font-semibold tabular-nums',
                          SEVERITY[item.severity],
                        )}
                      >
                        {item.count}
                      </span>
                      <span className="truncate text-gray-900">{label}</span>
                    </span>
                    {detail && (
                      <span className="shrink-0 text-xs text-gray">
                        {detail}
                      </span>
                    )}
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
