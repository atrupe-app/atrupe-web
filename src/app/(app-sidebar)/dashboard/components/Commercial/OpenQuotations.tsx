'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { PermissionGate } from '@/components/common/PermissionGate'

import { getDashboardOpenQuotations } from '@/actions/dashboard'

import { useDashboardValues } from '../DashboardValuesContext'

function Validity({ daysLeft }: { daysLeft: number | null }) {
  if (daysLeft == null) {
    return (
      <Badge status variant="neutralLight">
        sem validade
      </Badge>
    )
  }
  if (daysLeft < 0) {
    return (
      <Badge status variant="errorLight">
        {daysLeft === -1 ? 'venceu ontem' : `venceu há ${-daysLeft} dias`}
      </Badge>
    )
  }
  if (daysLeft === 0) {
    return (
      <Badge status variant="warningLight">
        vence hoje
      </Badge>
    )
  }
  return (
    <Badge status variant={daysLeft <= 3 ? 'warningLight' : 'neutralLight'}>
      {daysLeft === 1 ? 'vence amanhã' : `em ${daysLeft} dias`}
    </Badge>
  )
}

/**
 * Os orçamentos em aberto pela validade da proposta: os que vencem antes
 * primeiro. O vendedor vê os dele; quem vê a equipe vê os de todos.
 */
export function OpenQuotations({ className }: { className?: string }) {
  const { formatValue } = useDashboardValues()
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-open-quotations'],
    queryFn: () => getDashboardOpenQuotations(),
  })

  if (!isLoading && !data) return null

  return (
    <Card className={className}>
      <CardHeader className="flex-row items-center justify-between gap-3">
        <CardTitle>Orçamentos em aberto</CardTitle>
        <PermissionGate permissions={['sale:quotation:view']}>
          <Button asChild type="button" size="sm" variant="neutralOutline">
            <Link href="/vendas/orcamentos">Ver orçamentos</Link>
          </Button>
        </PermissionGate>
      </CardHeader>
      <CardContent className="p-6 pt-2">
        {isLoading || !data ? (
          <Skeleton className="h-[200px] w-full" />
        ) : !data.rows.length ? (
          <p className="py-6 text-center text-sm text-gray">
            Nenhum orçamento aguardando resposta.
          </p>
        ) : (
          <>
            <ul className="divide-y divide-gray-200 text-sm">
              {data.rows.map((row) => (
                <li key={row.id}>
                  <Link
                    href={`/vendas/orcamentos/${row.id}`}
                    className="flex items-center justify-between gap-3 py-2.5 hover:opacity-80"
                  >
                    <span className="min-w-0 truncate font-medium text-gray-900">
                      {row.client || '-'}
                    </span>
                    <span className="flex shrink-0 items-center gap-3">
                      <Validity daysLeft={row.daysLeft} />
                      {row.value != null && (
                        <span className="w-24 text-right font-medium tabular-nums">
                          {formatValue(row.value)}
                        </span>
                      )}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            {data.total > data.rows.length && (
              <p className="pt-2 text-xs text-gray">
                mais {data.total - data.rows.length} orçamentos aguardando
              </p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
