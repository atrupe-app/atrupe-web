'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

import { getDashboardSalesGoal } from '@/actions/dashboard'
import type { SalesGoalProgress } from '@/actions/dashboard'

import { cn } from '@/lib/utils'
import { formatPercent } from '@/i18n/format'
import { DEFAULT_LOCALE } from '@/i18n/config'

import { useDashboardValues } from '../DashboardValuesContext'
import { SalesGoalDialog } from './SalesGoalDialog'
import { monthLabel } from './month-label'

const percentOf = (value: number) =>
  formatPercent(value / 100, DEFAULT_LOCALE, 1)

// A barra vai até a meta; passou da meta, a barra fica cheia
const widthOf = (value: number, goal: number) =>
  `${Math.max(0, Math.min(100, (value / goal) * 100))}%`

/** A barra do vendido, com a marca de onde a meta mandava estar hoje. */
function GoalBar({
  progress,
  slim,
}: {
  progress: SalesGoalProgress
  slim?: boolean
}) {
  const goal = progress.goal ?? 0
  if (!goal) return null
  const ahead = (progress.ahead ?? 0) >= 0
  return (
    <div
      className={cn(
        'relative w-full rounded-full bg-gray-100',
        slim ? 'h-1.5' : 'h-3',
      )}
    >
      <div
        className={cn(
          'h-full rounded-full transition-all',
          ahead ? 'bg-success-500' : 'bg-brand-500',
        )}
        style={{ width: widthOf(progress.sold, goal) }}
      />
      {progress.expected != null && (
        <div
          className={cn(
            'absolute top-1/2 w-0.5 -translate-y-1/2 rounded bg-gray-900',
            slim ? 'h-3' : 'h-5',
          )}
          style={{ left: widthOf(progress.expected, goal) }}
        />
      )}
    </div>
  )
}

function PaceBadge({ progress }: { progress: SalesGoalProgress }) {
  const { formatValue } = useDashboardValues()
  if (progress.ahead == null) return null
  if (progress.missing === 0) {
    return (
      <Badge status variant="successLight">
        Meta batida
      </Badge>
    )
  }
  return progress.ahead >= 0 ? (
    <Badge status variant="successLight">
      {formatValue(progress.ahead)} acima da meta até hoje
    </Badge>
  ) : (
    <Badge status variant="errorLight">
      {formatValue(-progress.ahead)} abaixo da meta até hoje
    </Badge>
  )
}

/**
 * A meta de vendas do mês (Maicol, 01/12/2026): o vendido contra a meta, e
 * quanto está acima ou abaixo do que a meta mandava ter vendido até hoje,
 * pelos dias úteis. O vendedor vê a dele; quem vê a equipe vê a da empresa
 * (a soma) e a de cada vendedor. É sempre do mês atual, seja qual for o
 * período escolhido no painel.
 */
export function SalesGoalPanel() {
  const { formatValue, maskText } = useDashboardValues()
  const [editing, setEditing] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-sales-goal'],
    queryFn: () => getDashboardSalesGoal(),
  })

  if (isLoading) return <Skeleton className="h-[150px] w-full" />
  // A API ainda sem a rota, ou a pessoa sem a permissão de valores
  if (!data) return null

  const team = data.scope === 'COMPANY'
  const own = team ? data.company : (data.sellers[0] ?? data.company)
  const days = data.businessDays
  const byResult = team
    ? data.company.sellersByResult > 0
    : own.source === 'LAST_RESULT' || own.source === 'BEST_MONTH'

  return (
    <div className="space-y-4 border-b border-gray-200 pb-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="type-kpi-label">
            {team ? (
              <>Meta da empresa em {monthLabel(data.month)}</>
            ) : (
              <>Minha meta em {monthLabel(data.month)}</>
            )}
          </p>
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="type-kpi-value">{formatValue(own.sold)}</span>
            {own.goal != null && (
              <span className="text-sm text-gray">
                de {formatValue(own.goal)}
                {own.reachedPercent != null && (
                  <> · {maskText(percentOf(own.reachedPercent))}</>
                )}
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PaceBadge progress={own} />
          {data.canEdit && (
            <Button
              type="button"
              size="sm"
              variant="neutralOutline"
              onClick={() => setEditing(true)}
            >
              Definir metas
            </Button>
          )}
        </div>
      </div>

      {own.goal != null ? (
        <>
          <GoalBar progress={own} />
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <div>
              <p className="type-kpi-label">Meta por dia útil</p>
              <p className="text-sm font-medium text-gray-900">
                {formatValue(own.dailyGoal ?? 0)}
              </p>
            </div>
            <div>
              <p className="type-kpi-label">Esperado até hoje</p>
              <p className="text-sm font-medium text-gray-900">
                {formatValue(own.expected ?? 0)}
              </p>
            </div>
            <div>
              <p className="type-kpi-label">Falta para a meta</p>
              <p className="text-sm font-medium text-gray-900">
                {formatValue(own.missing ?? 0)}
              </p>
            </div>
            <div>
              <p className="type-kpi-label">Dias úteis</p>
              <p className="text-sm font-medium text-gray-900">
                {days.elapsed} de {days.total}
                {own.neededPerDay != null && (own.missing ?? 0) > 0 && (
                  <span className="font-normal text-gray">
                    {' '}
                    · {formatValue(own.neededPerDay)} por dia para bater
                  </span>
                )}
              </p>
            </div>
          </div>
        </>
      ) : (
        <p className="text-sm text-gray">
          Ainda não há meta nem mês anterior para servir de base: o painel
          mostra a venda do mês. No mês que vem, a base passa a ser o resultado
          deste mês.
        </p>
      )}

      {own.goal != null && byResult && (
        <p className="text-xs text-gray">
          {team ? (
            <>
              {data.company.sellersByResult} vendedor(es) sem meta definida: a
              base é o resultado de cada um.
            </>
          ) : own.source === 'BEST_MONTH' ? (
            <>
              Sem meta definida: a base é o seu melhor mês
              {own.baseMonth ? ` (${monthLabel(own.baseMonth)})` : ''}.
            </>
          ) : (
            <>
              Sem meta definida: a base é o seu resultado anterior
              {own.baseMonth ? ` (${monthLabel(own.baseMonth)})` : ''}.
            </>
          )}
        </p>
      )}

      {team && data.sellers.length > 1 && (
        <div className="space-y-3 border-t border-gray-200 pt-4">
          <p className="type-kpi-label">Por vendedor</p>
          {data.sellers.map((seller) => (
            <div key={seller.employeeId} className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="truncate font-medium text-gray-900">
                  {seller.name}
                </span>
                <span className="text-gray">
                  {formatValue(seller.sold)}
                  {seller.goal != null ? (
                    <> de {formatValue(seller.goal)}</>
                  ) : (
                    <> · sem meta</>
                  )}
                  {seller.ahead != null && (
                    <span
                      className={cn(
                        'ml-2 font-medium',
                        seller.ahead >= 0
                          ? 'text-success-700'
                          : 'text-error-700',
                      )}
                    >
                      {seller.ahead >= 0 ? '+' : '−'}
                      {formatValue(Math.abs(seller.ahead))}
                    </span>
                  )}
                </span>
              </div>
              <GoalBar progress={seller} slim />
            </div>
          ))}
        </div>
      )}

      {data.canEdit && (
        <SalesGoalDialog
          open={editing}
          onOpenChange={setEditing}
          sellers={data.sellers}
        />
      )}
    </div>
  )
}
