'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { PermissionGate } from '@/components/common/PermissionGate'

import { getDashboardFinanceWeek } from '@/actions/dashboard'

import { useDashboardValues } from './DashboardValuesContext'
import { DayColumns } from './DayColumns'
import { StatCard } from './StatCard'
import { KpiGroupHeader } from './KpiCard'
import { countLabel } from './count-label'

const FLOW = '/financeiro/fluxo-financeiro'

const days = (count: number) => (count === 1 ? 'há 1 dia' : `há ${count} dias`)

/**
 * As contas do dia e da semana (Maicol, 01/12/2026): o que pagar e receber
 * hoje e nos próximos dias de expediente, e o vencido para cobrar. Sem saldo
 * nem totais da empresa: é o painel do auxiliar financeiro.
 */
export function FinanceWeek() {
  // Os valores seguem o olho do painel: escondidos, sai a máscara
  const { formatValue } = useDashboardValues()
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-finance-week'],
    queryFn: () => getDashboardFinanceWeek(),
  })

  if (!isLoading && !data) return null
  const pay = data?.payables
  const receive = data?.receivables

  return (
    <section aria-label="Contas do dia e da semana" className="space-y-4">
      <KpiGroupHeader title="Contas do dia e da semana" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="A pagar hoje"
          tone="info"
          isLoading={isLoading}
          value={countLabel(pay?.cards.dueToday.count ?? 0, 'conta', 'contas')}
          detail={formatValue(pay?.cards.dueToday.amount ?? 0)}
          segments={pay?.cards.dueToday.segments}
          links={[
            {
              label: countLabel(
                pay?.cards.dueToday.parties ?? 0,
                'fornecedor',
                'fornecedores',
              ),
              href: FLOW,
            },
          ]}
        />
        <StatCard
          title="A receber hoje"
          tone="success"
          isLoading={isLoading}
          value={countLabel(
            receive?.cards.dueToday.count ?? 0,
            'parcela',
            'parcelas',
          )}
          detail={formatValue(receive?.cards.dueToday.amount ?? 0)}
          segments={receive?.cards.dueToday.segments}
          links={[
            {
              label: countLabel(
                receive?.cards.dueToday.parties ?? 0,
                'cliente',
                'clientes',
              ),
              href: FLOW,
            },
          ]}
        />
        <StatCard
          title="Pagamentos vencidos"
          tone="danger"
          isLoading={isLoading}
          value={countLabel(pay?.cards.overdue.count ?? 0, 'conta', 'contas')}
          detail={
            pay?.cards.overdue.oldestDays != null
              ? `a mais antiga ${days(pay.cards.overdue.oldestDays)}`
              : 'nenhuma conta em atraso'
          }
          segments={pay?.cards.overdue.segments}
          links={[
            {
              label: countLabel(
                pay?.cards.overdue.parties ?? 0,
                'fornecedor',
                'fornecedores',
              ),
              href: FLOW,
            },
          ]}
        />
        <StatCard
          title="Recebimentos vencidos"
          tone="warning"
          isLoading={isLoading}
          value={countLabel(
            receive?.cards.overdue.count ?? 0,
            'parcela',
            'parcelas',
          )}
          detail="para cobrar"
          segments={receive?.cards.overdue.segments}
          links={[
            {
              label: countLabel(
                receive?.cards.overdue.parties ?? 0,
                'cliente',
                'clientes',
              ),
              href: FLOW,
            },
          ]}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between gap-3">
            <CardTitle>A pagar na semana</CardTitle>
            <PermissionGate permissions={['financial:flow:view']}>
              <Button asChild type="button" size="sm" variant="neutralOutline">
                <Link href={FLOW}>Ver fluxo</Link>
              </Button>
            </PermissionGate>
          </CardHeader>
          <CardContent className="space-y-3 p-6">
            {isLoading || !pay || !data ? (
              <Skeleton className="h-[260px] w-full" />
            ) : (
              <>
                <DayColumns
                  days={pay.agenda}
                  today={data.today}
                  color="var(--chart-rose)"
                />
                <p className="type-kpi-label">Hoje</p>
                {!pay.today.rows.length ? (
                  <p className="text-sm text-gray">Nenhuma conta vence hoje.</p>
                ) : (
                  <ul className="divide-y divide-gray-200 text-sm">
                    {pay.today.rows.map((row, index) => (
                      <li
                        key={index}
                        className="flex items-center justify-between gap-3 py-2"
                      >
                        <span className="min-w-0 truncate text-gray-900">
                          {row.description || row.party || '-'}
                          {row.description && row.party && (
                            <span className="text-gray"> · {row.party}</span>
                          )}
                        </span>
                        <span className="shrink-0 font-medium tabular-nums">
                          {formatValue(row.amount)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {pay.today.total > pay.today.rows.length && (
                  <p className="text-xs text-gray">
                    mais {pay.today.total - pay.today.rows.length} contas hoje
                  </p>
                )}
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between gap-3">
            <CardTitle>A receber na semana</CardTitle>
            <PermissionGate permissions={['financial:flow:view']}>
              <Button asChild type="button" size="sm" variant="neutralOutline">
                <Link href={FLOW}>Ver fluxo</Link>
              </Button>
            </PermissionGate>
          </CardHeader>
          <CardContent className="space-y-3 p-6">
            {isLoading || !receive || !data ? (
              <Skeleton className="h-[260px] w-full" />
            ) : (
              <>
                <DayColumns
                  days={receive.agenda}
                  today={data.today}
                  color="var(--chart-brand)"
                />
                <p className="type-kpi-label">Vencidas para cobrar</p>
                {!receive.overdue.rows.length ? (
                  <p className="text-sm text-gray">Nenhuma parcela vencida.</p>
                ) : (
                  <ul className="divide-y divide-gray-200 text-sm">
                    {receive.overdue.rows.map((row, index) => (
                      <li
                        key={index}
                        className="flex items-center justify-between gap-3 py-2"
                      >
                        <span className="min-w-0 truncate text-gray-900">
                          {row.party || row.description || '-'}
                          <span className="text-gray">
                            {' '}
                            · venceu {days(row.overdueDays)}
                          </span>
                        </span>
                        <span className="shrink-0 font-medium tabular-nums">
                          {formatValue(row.amount)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {receive.overdue.total > receive.overdue.rows.length && (
                  <p className="text-xs text-gray">
                    mais {receive.overdue.total - receive.overdue.rows.length}{' '}
                    parcelas vencidas
                  </p>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  )
}
