'use client'

// React
import { useRouter } from '@/hooks/useRouter'
import type { DateRange } from 'react-day-picker'

// Components
import { DateRangePickerBasic } from '@/components/common/form/DateRangePickerBasic'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { SelectBasic } from '@/components/common/form/FormSelect'
import { PermissionGate } from '@/components/common/PermissionGate'

// Types
import type { SearchParamsType } from '@/types/coreTypes'
import { InUsePaymentConditionsSelectField } from '@/components/common/form/global-inputs/InUsePaymentConditionsSelectField'
import { InUseBankAccountsSelectField } from '@/components/common/form/global-inputs/InUseBankAccountsSelectField'
import { AccountCompanySelect } from '@/components/common/form/global-inputs/AccountCompanySelect'
import { MoreFilters } from '@/components/common/MoreFilters'

// Utils
import {
  calculatePeriodDates,
  formatDateToISO,
  parseDateFromISO,
  type PeriodType,
} from '@/lib/filter-utils'

const PERIOD_OPTIONS = [
  { value: 'current_month', label: 'Mês atual' },
  { value: 'last_month', label: 'Mês passado' },
  { value: 'next_7_days', label: 'Próximos 7 dias' },
  { value: 'next_30_days', label: 'Próximos 30 dias' },
  { value: 'next_month', label: 'Próximo mês' },
  { value: 'custom', label: 'Personalizado' },
]

interface Props extends SearchParamsType {
  // Contas a receber e a pagar usam o mesmo filtro (LITE part3, item 2):
  // com a permissão de ver a tela delas e com "Todos" no período, porque a
  // lista não nasce presa ao mês
  permissions?: string[]
  allowAllPeriods?: boolean
  // O filtro "Pendências" (PA-5): os títulos que liberam venda pendente.
  // Não vale em Contas a pagar
  showPendency?: boolean
  // O filtro "Tipo" (Maicol, 18/12/2026): só as receitas ou só as despesas.
  // Só no Fluxo financeiro; A receber e A pagar já são um lado só
  showType?: boolean
  // O filtro da empresa (CNPJ), na conta com duas ou mais (LL-1): em Contas
  // a pagar e a receber
  showCompany?: boolean
}

// Os filtros cabem numa linha (Maicol, 18/12/2026): cada caixa encolhe até
// 110 px e cresce até 220 px, dividindo a largura que houver; só quebra a
// linha quando nem no mínimo couberem
const FILTER_BASE =
  'w-full sm:w-auto sm:max-w-[220px] sm:flex-1 [&_label]:whitespace-nowrap'
const FILTER_WIDTH = `${FILTER_BASE} sm:min-w-[110px]`
// As duas com rótulo ou opção mais compridos pedem um mínimo maior
const FILTER_WIDTH_WIDE = `${FILTER_BASE} sm:min-w-[146px]`

export function FinancialFlowFilter({
  searchParams,
  permissions = ['financial:flow:edit'],
  allowAllPeriods = false,
  showPendency = true,
  showType = false,
  showCompany = false,
}: Props) {
  const router = useRouter()

  const searchParamsObject = new URLSearchParams(searchParams)
  const params = new URLSearchParams(searchParamsObject.toString())

  const { canCreateBankAccount, canProvision } = usePlanFeatures()

  const currentPeriod = (searchParams?.period as string) || ''
  const isCustomPeriod =
    currentPeriod === 'custom' ||
    (!currentPeriod && (searchParams?.startDate || searchParams?.endDate))

  const defaultDateRange: DateRange | undefined =
    searchParams?.startDate && searchParams?.endDate
      ? {
          from: parseDateFromISO(searchParams.startDate as string),
          to: parseDateFromISO(searchParams.endDate as string),
        }
      : undefined

  const handleFilter = (key: string, value: string) => {
    if (!value || value === 'all') {
      params.delete(key)
    } else {
      params.set(key, value)
    }

    params.delete('page')

    router.push(`?${params.toString()}`)
  }

  const handlePeriodChange = (period: string) => {
    params.delete('page')
    if (period === 'all') {
      params.delete('period')
      params.delete('startDate')
      params.delete('endDate')
      router.push(`?${params.toString()}`)
      return
    }
    params.set('period', period)

    if (period === 'custom') {
      router.push(`?${params.toString()}`)
      return
    }

    const dates = calculatePeriodDates(period as PeriodType)
    if (dates) {
      params.set('startDate', formatDateToISO(dates.startDate))
      params.set('endDate', formatDateToISO(dates.endDate))
    }

    router.push(`?${params.toString()}`)
  }

  // Os filtros que ficam dentro de "Mais filtros" (Maicol, 22/12/2026): à
  // vista, só o período, o status e a busca
  // A data que a lista usa e a ordem saíram dos ícones do cabeçalho e vieram
  // para cá (Maicol, 22/12/2026): só contam quando fogem do padrão
  // (vencimento, mais recente primeiro)
  const MORE_KEYS = [
    'dateType',
    'sort',
    'bankAccountId',
    'type',
    'pendency',
    'subCompanyId',
    'paymentConditionId',
  ]
  const moreActive = MORE_KEYS.filter((key) => {
    const value = searchParamsObject.get(key)
    if (key === 'dateType') return value === 'paidDate'
    if (key === 'sort') return value === 'asc'
    return !!value
  }).length
  const clearMore = () => {
    MORE_KEYS.forEach((key) => params.delete(key))
    params.delete('page')
    router.push(`?${params.toString()}`)
  }

  const handleDateRangeChange = (range: DateRange | undefined) => {
    params.set('period', 'custom')

    if (range?.from && range?.to) {
      params.set('startDate', formatDateToISO(range.from))
      params.set('endDate', formatDateToISO(range.to))
    } else {
      params.delete('startDate')
      params.delete('endDate')
    }

    params.delete('page')

    router.push(`?${params.toString()}`)
  }

  return (
    <PermissionGate permissions={permissions}>
      <>
        <SelectBasic
          name="period"
          label="Período"
          placeholder="Selecione o período"
          className={FILTER_WIDTH}
          options={
            allowAllPeriods
              ? [{ value: 'all', label: 'Todos' }, ...PERIOD_OPTIONS]
              : PERIOD_OPTIONS
          }
          value={currentPeriod || (allowAllPeriods ? 'all' : '')}
          onChange={handlePeriodChange}
        />
        {isCustomPeriod && (
          <DateRangePickerBasic
            label="Período personalizado"
            placeholder="Selecione o período"
            className={FILTER_WIDTH}
            value={defaultDateRange}
            onChange={handleDateRangeChange}
          />
        )}
        <SelectBasic
          name="status"
          label="Status"
          placeholder="Selecione o status"
          className={FILTER_WIDTH}
          options={[
            { value: 'all', label: 'Todas' },
            { value: 'PENDING', label: 'Em aberto' },
            { value: 'PAID', label: 'Pago' },
            { value: 'PROVISIONED', label: 'Provisionado' },
            { value: 'OVERDUE', label: 'Atrasado' },
            { value: 'CANCELED', label: 'Cancelado' },
          ].filter((opt) => canProvision() || opt.value !== 'PROVISIONED')}
          value={searchParams?.status || 'all'}
          onChange={(value) => handleFilter('status', value)}
        />
        <MoreFilters activeCount={moreActive} onClear={clearMore}>
          <SelectBasic
            name="dateType"
            label="Ver por"
            className={FILTER_WIDTH_WIDE}
            options={[
              { value: 'dueDate', label: 'Data de vencimento' },
              { value: 'paidDate', label: 'Data de pagamento' },
            ]}
            value={
              searchParams?.dateType === 'paidDate' ? 'paidDate' : 'dueDate'
            }
            onChange={(value) =>
              handleFilter('dateType', value === 'paidDate' ? value : '')
            }
          />
          <SelectBasic
            name="sort"
            label="Ordem"
            className={FILTER_WIDTH_WIDE}
            options={[
              { value: 'desc', label: 'Mais recente primeiro' },
              { value: 'asc', label: 'Mais antigo primeiro' },
            ]}
            value={searchParams?.sort === 'asc' ? 'asc' : 'desc'}
            onChange={(value) =>
              handleFilter('sort', value === 'asc' ? value : '')
            }
          />
          {canCreateBankAccount() && (
            <InUseBankAccountsSelectField
              noForm
              name="bankAccountId"
              placeholder="Selecione uma conta"
              value={searchParams?.bankAccountId || 'all'}
              additionalOnChange={(value) =>
                handleFilter('bankAccountId', value)
              }
              width={FILTER_WIDTH}
            />
          )}
          {showType && (
            <SelectBasic
              name="type"
              label="Tipo"
              placeholder="Selecione"
              className={FILTER_WIDTH}
              options={[
                { value: 'all', label: 'Todas' },
                { value: 'receivable', label: 'Receitas' },
                { value: 'payable', label: 'Despesas' },
              ]}
              value={searchParams?.type || 'all'}
              onChange={(value) => handleFilter('type', value)}
            />
          )}
          {showPendency && (
            <SelectBasic
              name="pendency"
              label="Pendências"
              placeholder="Selecione"
              className={FILTER_WIDTH_WIDE}
              options={[
                { value: 'all', label: 'Todas' },
                { value: 'true', label: '⚠️ Só as que liberam venda' },
              ]}
              value={searchParams?.pendency || 'all'}
              onChange={(value) => handleFilter('pendency', value)}
            />
          )}
          {showCompany && (
            <AccountCompanySelect
              withAll
              className={FILTER_WIDTH}
              value={searchParams?.subCompanyId as string | undefined}
              onChange={(value) => handleFilter('subCompanyId', value)}
            />
          )}
          <InUsePaymentConditionsSelectField
            noForm
            name="paymentConditionId"
            placeholder="Selecione uma forma de pagamento"
            value={searchParams?.paymentConditionId || 'all'}
            additionalOnChange={(value) =>
              handleFilter('paymentConditionId', value)
            }
            width={FILTER_WIDTH_WIDE}
          />
        </MoreFilters>
      </>
    </PermissionGate>
  )
}
