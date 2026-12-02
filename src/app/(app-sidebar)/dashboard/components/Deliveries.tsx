'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { PermissionGate } from '@/components/common/PermissionGate'

import { getDashboardDeliveries } from '@/actions/dashboard'
import { truncateString } from '@/lib/utils'

import { DayColumns } from './DayColumns'
import { StatCard } from './StatCard'
import { KpiGroupHeader } from './KpiCard'
import { shortDate } from './day-label'

const AGENDA = '/producao/agenda-de-entrega'

function useDeliveries() {
  return useQuery({
    queryKey: ['dashboard-deliveries'],
    queryFn: () => getDashboardDeliveries(),
  })
}

function AgendaButton() {
  return (
    <PermissionGate permissions={['production:delivery_schedule:view']}>
      <Button asChild type="button" size="sm" variant="neutralOutline">
        <Link href={AGENDA}>Ver agenda</Link>
      </Button>
    </PermissionGate>
  )
}

/** O resumo curto das entregas, para o painel do administrador. */
export function DeliveriesSummary() {
  const { data, isLoading } = useDeliveries()
  if (!isLoading && !data) return null

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-3">
        <CardTitle>Entregas</CardTitle>
        <AgendaButton />
      </CardHeader>
      <CardContent className="space-y-3 p-6">
        {isLoading || !data ? (
          <Skeleton className="h-[240px] w-full" />
        ) : (
          <>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <p className="type-kpi-label">Hoje</p>
                <p className="type-kpi-value">{data.todayCount}</p>
              </div>
              <div>
                <p className="type-kpi-label">Na semana</p>
                <p className="type-kpi-value">{data.weekCount}</p>
              </div>
              <div>
                <p className="type-kpi-label">Atrasadas</p>
                <p className="type-kpi-value text-error-700">
                  {data.lateCount}
                </p>
              </div>
            </div>
            <DayColumns
              days={data.days.slice(0, 5)}
              today={data.today}
              color="var(--chart-brand)"
            />
          </>
        )}
      </CardContent>
    </Card>
  )
}

/**
 * As entregas (Maicol, 01/12/2026): o painel de quem produz no START, que
 * tem a agenda de entrega sem etapas. Sem valores em dinheiro.
 */
export function Deliveries() {
  const { data, isLoading } = useDeliveries()
  if (!isLoading && !data) return null

  const change =
    data && data.deliveredPreviousMonth > 0
      ? Math.round(
          ((data.deliveredMonth - data.deliveredPreviousMonth) /
            data.deliveredPreviousMonth) *
            100,
        )
      : null

  return (
    <section aria-label="Entregas" className="space-y-4">
      <KpiGroupHeader title="Entregas" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Entregas hoje"
          tone="info"
          isLoading={isLoading}
          value={String(data?.todayCount ?? 0)}
          detail="marcadas para hoje"
          segments={[{ label: 'Hoje', amount: data?.todayCount ?? 0 }]}
          links={[{ label: 'Ver a agenda', href: AGENDA }]}
        />
        <StatCard
          title="Entregas na semana"
          tone="success"
          isLoading={isLoading}
          value={String(data?.weekCount ?? 0)}
          detail="de hoje até o fim da semana"
          segments={(data?.days ?? []).slice(0, 5).map((day) => ({
            label: shortDate(day.date),
            amount: day.count,
          }))}
          links={[{ label: 'Ver a agenda', href: AGENDA }]}
        />
        <StatCard
          title="Atrasadas"
          tone="danger"
          isLoading={isLoading}
          value={String(data?.lateCount ?? 0)}
          detail={
            data?.oldestLateDays != null
              ? data.oldestLateDays === 1
                ? 'a mais antiga há 1 dia'
                : `a mais antiga há ${data.oldestLateDays} dias`
              : 'nenhuma entrega atrasada'
          }
          segments={[{ label: 'Atrasadas', amount: data?.lateCount ?? 0 }]}
          links={[{ label: 'Ver a agenda', href: AGENDA }]}
        />
        <StatCard
          title="Entregues no mês"
          tone="neutral"
          isLoading={isLoading}
          value={String(data?.deliveredMonth ?? 0)}
          detail={
            change == null
              ? 'sem entrega no mês anterior para comparar'
              : change >= 0
                ? `${change}% a mais que no mês anterior até hoje`
                : `${-change}% a menos que no mês anterior até hoje`
          }
          segments={[{ label: 'Mês', amount: data?.deliveredMonth ?? 0 }]}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between gap-3">
            <CardTitle>Entregas dos próximos dias</CardTitle>
            <AgendaButton />
          </CardHeader>
          <CardContent className="p-6">
            {isLoading || !data ? (
              <Skeleton className="h-[170px] w-full" />
            ) : (
              <DayColumns
                days={data.days}
                today={data.today}
                color="var(--chart-brand)"
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Atrasadas e de hoje</CardTitle>
          </CardHeader>
          <CardContent className="p-6 pt-2">
            {isLoading || !data ? (
              <Skeleton className="h-[170px] w-full" />
            ) : !data.attention.length ? (
              <p className="py-6 text-center text-sm text-gray">
                Nenhuma entrega atrasada nem para hoje.
              </p>
            ) : (
              <ul className="divide-y divide-gray-200 text-sm">
                {data.attention.map((row) => (
                  <li
                    key={row.id}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <Link
                      href={
                        row.orderId
                          ? `/vendas/ordens-de-servico/${row.orderId}`
                          : AGENDA
                      }
                      className="min-w-0 hover:opacity-80"
                    >
                      <p className="truncate font-medium text-gray-900">
                        {row.client || '-'}
                      </p>
                      <p className="truncate text-xs text-gray">
                        {row.code}
                        {row.description
                          ? ` · ${truncateString(50, row.description)}`
                          : ''}
                      </p>
                    </Link>
                    {row.lateDays > 0 ? (
                      <Badge status variant="errorLight">
                        {row.lateDays === 1
                          ? 'Atrasada 1 dia'
                          : `Atrasada ${row.lateDays} dias`}
                      </Badge>
                    ) : (
                      <Badge status variant="warningLight">
                        Entrega hoje
                      </Badge>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  )
}
