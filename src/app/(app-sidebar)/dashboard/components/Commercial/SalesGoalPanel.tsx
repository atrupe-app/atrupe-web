'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

import { getDashboardSalesGoal } from '@/actions/dashboard'
import type { SalesGoalProgress } from '@/actions/dashboard'

import { cn } from '@/lib/utils'
import { formatPercent } from '@/i18n/format'
import { DEFAULT_LOCALE } from '@/i18n/config'

import { useDashboardValues } from '../DashboardValuesContext'
import { GoalChart } from './GoalChart'
import { SalesGoalDialog } from './SalesGoalDialog'
import { monthLabel } from './month-label'

// O servidor manda a porcentagem já em pontos (25 é 25%), como o
// formatPercent espera
const percentOf = (value: number) => formatPercent(value, DEFAULT_LOCALE, 1)

// A barra vai até a meta; passou da meta, a barra fica cheia
const widthOf = (value: number, goal: number) =>
  `${Math.max(0, Math.min(100, (value / goal) * 100))}%`

export function useSalesGoal() {
  return useQuery({
    queryKey: ['dashboard-sales-goal'],
    queryFn: () => getDashboardSalesGoal(),
  })
}

/** A barra do vendido, com a marca de onde a meta mandava estar hoje. */
function GoalBar({ progress }: { progress: SalesGoalProgress }) {
  const goal = progress.goal ?? 0
  if (!goal) return null
  const ahead = (progress.ahead ?? 0) >= 0
  return (
    <div className="relative h-1.5 w-full rounded-full bg-gray-100">
      <div
        className={cn(
          'h-full rounded-full transition-all',
          ahead ? 'bg-success-500' : 'bg-brand-500',
        )}
        style={{ width: widthOf(progress.sold, goal) }}
      />
      {progress.expected != null && (
        <div
          className="absolute top-1/2 h-3 w-0.5 -translate-y-1/2 rounded bg-gray-900"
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
 * A meta de vendas do mês (Maicol, 01/12/2026): o vendido acumulado contra
 * o ritmo da meta pelos dias úteis, e quanto está acima ou abaixo do que a
 * meta mandava ter vendido até hoje. O vendedor vê a dele; quem vê a equipe
 * vê a da empresa (a soma). É sempre do mês atual, seja qual for o período
 * escolhido no painel.
 */
export function SalesGoalCard({ className }: { className?: string }) {
  const { formatValue, maskText } = useDashboardValues()
  const [editing, setEditing] = useState(false)
  const { data, isLoading } = useSalesGoal()

  if (isLoading) {
    return (
      <Card className={cn('p-6', className)}>
        <Skeleton className="h-[360px] w-full" />
      </Card>
    )
  }
  // A API ainda sem a rota, ou a pessoa sem a permissão de valores
  if (!data) return null

  const team = data.scope === 'COMPANY'
  const own = team ? data.company : (data.sellers[0] ?? data.company)
  const days = data.businessDays
  const byResult = team
    ? data.company.sellersByResult > 0
    : own.source === 'LAST_RESULT' || own.source === 'BEST_MONTH'

  return (
    <Card className={className}>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
        <CardTitle>
          {team ? (
            <>Meta da empresa em {monthLabel(data.month)}</>
          ) : (
            <>Minha meta em {monthLabel(data.month)}</>
          )}
        </CardTitle>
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
      </CardHeader>
      <CardContent className="space-y-4 p-6">
        {/* Quatro números lado a lado quando cabem; valor grande (R$ 101.155,26) desce para a linha de baixo em vez de encostar no vizinho */}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] gap-4">
          <div>
            <p className="type-kpi-label">Vendido</p>
            <p className="type-kpi-value">{formatValue(own.sold)}</p>
            <p className="text-xs text-gray">
              {own.goal != null && own.reachedPercent != null ? (
                <>
                  {maskText(percentOf(own.reachedPercent))} da meta de{' '}
                  {formatValue(own.goal)}
                </>
              ) : (
                <>ainda sem meta</>
              )}
            </p>
          </div>
          <div>
            <p className="type-kpi-label">Esperado até hoje</p>
            <p className="type-kpi-value">
              {own.expected != null ? formatValue(own.expected) : '-'}
            </p>
            <p className="text-xs text-gray">
              {days.elapsed} de {days.total} dias úteis
            </p>
          </div>
          <div>
            <p className="type-kpi-label">Falta para a meta</p>
            <p className="type-kpi-value">
              {own.missing != null ? formatValue(own.missing) : '-'}
            </p>
            <p className="text-xs text-gray">
              {own.neededPerDay != null && (own.missing ?? 0) > 0 ? (
                <>{formatValue(own.neededPerDay)} por dia útil</>
              ) : (
                <>&nbsp;</>
              )}
            </p>
          </div>
          <div>
            <p className="type-kpi-label">Meta por dia útil</p>
            <p className="type-kpi-value">
              {own.dailyGoal != null ? formatValue(own.dailyGoal) : '-'}
            </p>
            <p className="text-xs text-gray">&nbsp;</p>
          </div>
        </div>

        {data.pace?.length ? (
          <GoalChart pace={data.pace} goal={own.goal} />
        ) : null}

        {own.goal == null && (
          <p className="text-xs text-gray">
            Ainda não há meta nem mês anterior para servir de base: o painel
            mostra a venda do mês. No mês que vem, a base passa a ser o
            resultado deste mês.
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
      </CardContent>

      {data.canEdit && (
        <SalesGoalDialog
          open={editing}
          onOpenChange={setEditing}
          sellers={data.sellers}
        />
      )}
    </Card>
  )
}

/** A meta de cada vendedor, para quem vê a equipe. */
export function SellersGoalCard({ className }: { className?: string }) {
  const { formatValue } = useDashboardValues()
  const { data, isLoading } = useSalesGoal()

  if (isLoading) {
    return (
      <Card className={cn('p-6', className)}>
        <Skeleton className="h-[200px] w-full" />
      </Card>
    )
  }
  if (!data || data.scope !== 'COMPANY') return null

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>Meta por vendedor</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 p-6 pt-2">
        {!data.sellers.length && (
          <p className="text-sm text-gray">
            Nenhum colaborador com perfil de vendedor.
          </p>
        )}
        {data.sellers.map((seller) => (
          <div key={seller.employeeId} className="space-y-1.5">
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
                      seller.ahead >= 0 ? 'text-success-700' : 'text-error-700',
                    )}
                  >
                    {seller.ahead >= 0 ? '+' : '−'}
                    {formatValue(Math.abs(seller.ahead))}
                  </span>
                )}
              </span>
            </div>
            <GoalBar progress={seller} />
          </div>
        ))}
        {data.sellers.some((seller) => seller.goal != null) && (
          <p className="text-xs text-gray">
            A marca preta é onde a meta mandava estar hoje.
          </p>
        )}
      </CardContent>
    </Card>
  )
}
