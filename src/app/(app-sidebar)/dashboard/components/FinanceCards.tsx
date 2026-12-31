'use client'

import { useQuery } from '@tanstack/react-query'

import { getDashboardFinance } from '@/actions/dashboard'
import type { DashboardBucket, DashboardFinance } from '@/actions/dashboard'
import { RankingBarChart } from '@/app/(app-sidebar)/relatorios/vendas/components/RankingBarChart'
import { formatCompactBrl } from '@/app/(app-sidebar)/relatorios/vendas/components/ranking-chart-layout'
import { usePermissions } from '@/hooks/usePermissions'

import { useDashboardValues } from './DashboardValuesContext'
import { StatCard } from './StatCard'
import { countLabel } from './count-label'

type DashboardFilters = { startDate?: string; endDate?: string }

const FLOW = '/financeiro/fluxo-financeiro'

export function useDashboardFinance(filters: DashboardFilters) {
  return useQuery({
    queryKey: ['dashboard-finance', filters],
    queryFn: () => getDashboardFinance(filters),
  })
}

const EMPTY: DashboardBucket = {
  amount: 0,
  count: 0,
  parties: 0,
  segments: [],
  oldestDays: null,
}

function useBucketLinks(who: 'clientes' | 'fornecedores') {
  const { hasPermission } = usePermissions()
  const href = hasPermission('financial:flow:view') ? FLOW : undefined
  return (bucket: DashboardBucket, what: 'parcelas' | 'contas') => [
    {
      label:
        who === 'clientes'
          ? countLabel(bucket.parties, 'cliente', 'clientes')
          : countLabel(bucket.parties, 'fornecedor', 'fornecedores'),
      href,
    },
    {
      label:
        what === 'parcelas'
          ? countLabel(bucket.count, 'parcela', 'parcelas')
          : countLabel(bucket.count, 'conta', 'contas'),
      href,
    },
  ]
}

const overdueDetail = (bucket: DashboardBucket, none: string) =>
  bucket.oldestDays == null
    ? none
    : bucket.oldestDays === 1
      ? 'mais antiga há 1 dia'
      : `mais antiga há ${bucket.oldestDays} dias`

/** A fileira do que entra: recebidas, vence hoje, no prazo e vencidas. */
export function ReceivableCards({
  data,
  isLoading,
}: {
  data: DashboardFinance | null | undefined
  isLoading: boolean
}) {
  const { formatValue } = useDashboardValues()
  const links = useBucketLinks('clientes')
  const cards = data?.receivables
  const paid = cards?.paid ?? EMPTY
  const dueToday = cards?.dueToday ?? EMPTY
  const open = cards?.open ?? EMPTY
  const overdue = cards?.overdue ?? EMPTY

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        title="Recebidas"
        tone="success"
        isLoading={isLoading}
        value={formatValue(paid.amount)}
        detail={`${paid.count} recebimentos no período`}
        segments={paid.segments}
        links={links(paid, 'parcelas')}
      />
      <StatCard
        title="A receber hoje"
        tone="info"
        isLoading={isLoading}
        value={formatValue(dueToday.amount)}
        detail="vencem hoje"
        segments={dueToday.segments}
        links={links(dueToday, 'parcelas')}
      />
      <StatCard
        title="A receber no período"
        tone="warning"
        isLoading={isLoading}
        value={formatValue(open.amount)}
        detail="em aberto, no prazo"
        segments={open.segments}
        links={links(open, 'parcelas')}
      />
      <StatCard
        title="Vencidas a receber (total)"
        tone="danger"
        isLoading={isLoading}
        value={formatValue(overdue.amount)}
        detail={overdueDetail(overdue, 'nenhuma parcela em atraso')}
        segments={overdue.segments}
        links={links(overdue, 'parcelas')}
      />
    </div>
  )
}

/** A fileira do que sai: pagas, vence hoje, no prazo e vencidas. */
export function PayableCards({
  data,
  isLoading,
}: {
  data: DashboardFinance | null | undefined
  isLoading: boolean
}) {
  const { formatValue } = useDashboardValues()
  const links = useBucketLinks('fornecedores')
  const cards = data?.payables
  const paid = cards?.paid ?? EMPTY
  const dueToday = cards?.dueToday ?? EMPTY
  const open = cards?.open ?? EMPTY
  const overdue = cards?.overdue ?? EMPTY

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        title="Pagas"
        tone="neutral"
        isLoading={isLoading}
        value={formatValue(paid.amount)}
        detail={`${paid.count} pagamentos no período`}
        segments={paid.segments}
        links={links(paid, 'contas')}
      />
      <StatCard
        title="A pagar hoje"
        tone="info"
        isLoading={isLoading}
        value={formatValue(dueToday.amount)}
        detail="vencem hoje"
        segments={dueToday.segments}
        links={links(dueToday, 'contas')}
      />
      <StatCard
        title="A pagar no período"
        tone="warning"
        isLoading={isLoading}
        value={formatValue(open.amount)}
        detail="em aberto, no prazo"
        segments={open.segments}
        links={links(open, 'contas')}
      />
      <StatCard
        title="Vencidas a pagar (total)"
        tone="danger"
        isLoading={isLoading}
        value={formatValue(overdue.amount)}
        detail={overdueDetail(overdue, 'nenhuma conta em atraso')}
        segments={overdue.segments}
        links={links(overdue, 'contas')}
      />
    </div>
  )
}

/**
 * A fileira do administrador: o que entrou, o que falta entrar, o vencido e
 * o saldo do período (recebido menos pago).
 */
export function CompanyFinanceCards({
  data,
  isLoading,
}: {
  data: DashboardFinance | null | undefined
  isLoading: boolean
}) {
  const { formatValue } = useDashboardValues()
  const links = useBucketLinks('clientes')
  const paid = data?.receivables.paid ?? EMPTY
  const open = data?.receivables.open ?? EMPTY
  const overdue = data?.receivables.overdue ?? EMPTY
  const paidOut = data?.payables.paid ?? EMPTY
  const balance = paid.amount - paidOut.amount

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        title="Recebidas"
        tone="success"
        isLoading={isLoading}
        value={formatValue(paid.amount)}
        detail={`${paid.count} recebimentos no período`}
        segments={paid.segments}
        links={links(paid, 'parcelas')}
      />
      <StatCard
        title="A receber no período"
        tone="warning"
        isLoading={isLoading}
        value={formatValue(open.amount)}
        detail="em aberto, no prazo"
        segments={open.segments}
        links={links(open, 'parcelas')}
      />
      <StatCard
        title="Vencidas a receber (total)"
        tone="danger"
        isLoading={isLoading}
        value={formatValue(overdue.amount)}
        detail={overdueDetail(overdue, 'nenhuma parcela em atraso')}
        segments={overdue.segments}
        links={links(overdue, 'parcelas')}
      />
      <StatCard
        title="Saldo do período"
        tone={balance >= 0 ? 'info' : 'danger'}
        isLoading={isLoading}
        value={formatValue(balance)}
        detail="recebido menos pago"
        segments={[
          { label: 'Receitas', amount: paid.amount },
          { label: 'Despesas', amount: paidOut.amount },
        ]}
        links={[
          { label: `Receitas ${formatValue(paid.amount)}` },
          { label: `Despesas ${formatValue(paidOut.amount)}` },
        ]}
      />
    </div>
  )
}

/** Quem mais deve: só o que está vencido (Maicol, 01/12/2026). */
export function Debtors({
  data,
  isLoading,
}: {
  data: DashboardFinance | null | undefined
  isLoading: boolean
}) {
  const { showValues, formatValue, maskText } = useDashboardValues()
  return (
    <RankingBarChart
      title="Maiores devedores (só o vencido)"
      nameLabel="Cliente"
      items={(data?.debtors ?? []).map((row) => ({
        name: row.name,
        value: row.amount,
      }))}
      isLoading={isLoading}
      formatValue={(value) => maskText(formatCompactBrl(value))}
      formatTooltip={formatValue}
      hideActions={!showValues}
      emptyText="Nenhum cliente com parcela vencida."
    />
  )
}

export function ExpensesByNature({
  data,
  isLoading,
}: {
  data: DashboardFinance | null | undefined
  isLoading: boolean
}) {
  const { showValues, formatValue, maskText } = useDashboardValues()
  return (
    <RankingBarChart
      title="Despesas pagas pelo plano de contas"
      nameLabel="Conta"
      items={(data?.expensesByNature ?? []).map((row) => ({
        name: row.name,
        value: row.amount,
      }))}
      isLoading={isLoading}
      formatValue={(value) => maskText(formatCompactBrl(value))}
      formatTooltip={formatValue}
      hideActions={!showValues}
      emptyText="Nenhuma despesa paga no período."
    />
  )
}
