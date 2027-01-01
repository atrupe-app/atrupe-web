// O período dos filtros da tela: as datas da URL ou, sem elas, as do período
// escolhido (mês atual por padrão). Os cartões e o quadro do ponto de
// equilíbrio pedem o mesmo período

import {
  calculatePeriodDates,
  formatDateToISO,
  type PeriodType,
} from '@/lib/filter-utils'

import type { SearchParamsType } from '@/types/coreTypes'

export function periodFiltersOf(
  searchParams: SearchParamsType['searchParams'],
): { startDate?: string; endDate?: string } {
  if (searchParams?.startDate && searchParams?.endDate) {
    return {
      startDate: searchParams.startDate as string,
      endDate: searchParams.endDate as string,
    }
  }
  const period = (searchParams?.period as PeriodType) || 'current_month'
  const dates = calculatePeriodDates(period)
  return dates
    ? {
        startDate: formatDateToISO(dates.startDate),
        endDate: formatDateToISO(dates.endDate),
      }
    : {}
}
