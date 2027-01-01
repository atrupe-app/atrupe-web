'use client'

// React / Next
import { useState } from 'react'

// UI
import { Card } from '@/components/ui/card'
import { TooltipProvider } from '@/components/ui/tooltip'

// Components
import {
  FilteredDataEmpty,
  ListDataTotalEmpty,
} from '@/components/common/TableEmptyState'
import { SummaryCards } from './SummaryCards'
import { LoadError } from '../../components/LoadError'
import { AdminExpensesData } from './AdminExpensesData'
import { MonthlyPaidChart } from './MonthlyPaidChart'
import { EditCriterionModal } from './EditCriterion'
import { ExpenseAllocationDialog } from './ExpenseAllocationDialog'
import { AdminExpensesFilter } from './AdminExpensesFilter'
import { ListSkeleton } from '@/components/common/ListSkeleton'
import { FetchingRegion } from '@/components/common/FetchingRegion'
import { TableFiltersHeader } from '@/components/common/TableHeader'

// Types
import type { SearchParamsType } from '@/types/coreTypes'
import type { AdminExpenseAccount } from '../../types'

// Actions
import { CompositionDonut } from '@/components/common/charts/CompositionDonut'
import { getAdminExpenses, getAdminExpensesTotals } from '@/actions/cost-base'

// Hooks / Store / Consts
import { formatReferenceMonth } from '../../reference-month'

// Third-party
import { useQuery, keepPreviousData } from '@tanstack/react-query'

// Icons
import { IconReceipt } from '@tabler/icons-react'

// Num objeto, para a extração de textos achar (IN-7)
const otherAccounts = { label: 'Outras contas' }

export function AdminExpenses({ searchParams }: SearchParamsType) {
  const [editing, setEditing] = useState<AdminExpenseAccount>()
  const [allocating, setAllocating] = useState<AdminExpenseAccount>()

  const { data: totals, isLoading: isLoadingTotals } = useQuery({
    staleTime: Infinity,
    queryKey: ['admin-expense-totals'],
    queryFn: () => getAdminExpensesTotals(),
  })

  const { data, isLoading, isPlaceholderData } = useQuery({
    staleTime: Infinity,
    // Filtro e busca mantêm a lista anterior até a nova chegar
    placeholderData: keepPreviousData,
    queryKey: ['admin-expense-list', searchParams],
    queryFn: () => getAdminExpenses({ filters: searchParams }),
  })

  const accounts = data?.data?.accounts || []
  const hasAnyAccount = (totals?.data?.total ?? 0) > 0
  const failed = [totals, data].find((response) => response?.success === false)
  const referenceMonth = formatReferenceMonth(data?.data?.referenceMonth)
  // Onde o custo mensal está (25/12/2026): as cinco maiores contas e o
  // resto somado, no mesmo gráfico da composição do custo do patrimônio
  const ranked = accounts
    .filter((account) => (account.referenceValue ?? 0) > 0)
    .sort((a, b) => (b.referenceValue ?? 0) - (a.referenceValue ?? 0))
  const others = ranked
    .slice(5)
    .reduce((sum, account) => sum + (account.referenceValue ?? 0), 0)
  const shareParts = [
    ...ranked.slice(0, 5).map((account) => ({
      name: account.name,
      value: account.referenceValue ?? 0,
    })),
    ...(others ? [{ name: otherAccounts.label, value: others }] : []),
  ]

  return (
    <TooltipProvider>
      <div className="space-y-5">
        <SummaryCards totals={totals?.data} isLoading={isLoadingTotals} />
        {ranked.length > 1 && (
          <Card className="flex flex-wrap gap-x-10 gap-y-6 p-5">
            <div>
              <p className="mb-3 text-sm font-medium text-gray-700">
                Composição do custo mensal de referência
              </p>
              <CompositionDonut parts={shareParts} side />
            </div>
            <MonthlyPaidChart
              accounts={accounts}
              referenceMonth={data?.data?.referenceMonth ?? ''}
            />
          </Card>
        )}
        <Card>
          {isLoadingTotals ? (
            <ListSkeleton cols={8} filters={2} />
          ) : failed ? (
            <LoadError message={failed.message} />
          ) : !hasAnyAccount ? (
            <ListDataTotalEmpty
              icon={IconReceipt}
              title="Nenhuma despesa administrativa encontrada"
              description="As contas aparecem aqui assim que houver lançamentos nelas."
            />
          ) : (
            <>
              <TableFiltersHeader searchParams={searchParams}>
                <AdminExpensesFilter searchParams={searchParams} />
                {referenceMonth ? (
                  <p className="text-sm text-gray pb-3">
                    Médias calculadas até {referenceMonth}
                  </p>
                ) : null}
              </TableFiltersHeader>
              <FetchingRegion isFetching={isPlaceholderData}>
                {isLoading || accounts.length ? (
                  <AdminExpensesData
                    accounts={accounts}
                    isLoading={isLoading}
                    onEdit={setEditing}
                    onAllocate={setAllocating}
                  />
                ) : (
                  <FilteredDataEmpty description="Nenhuma conta atende aos filtros escolhidos." />
                )}
              </FetchingRegion>
            </>
          )}
        </Card>
        <EditCriterionModal
          account={editing}
          open={!!editing}
          onOpenChange={() => setEditing(undefined)}
        />
        <ExpenseAllocationDialog
          account={allocating}
          open={!!allocating}
          onOpenChange={() => setAllocating(undefined)}
        />
      </div>
    </TooltipProvider>
  )
}
