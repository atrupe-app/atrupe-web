'use server'

import apiInstance from '@/lib/api'
import type {
  SectorBreakEvenData,
  SectorReportData,
} from '@/app/(app-sidebar)/relatorios/resultado-por-setor/types'

interface SectorReportFilters {
  startDate?: string
  endDate?: string
}

export async function getSectorResults(
  filters?: SectorReportFilters,
): Promise<SectorReportData> {
  const api = await apiInstance()
  try {
    const res = await api.get('/report/sector-results', { params: filters })
    return res.data
  } catch (error) {
    console.error('Error fetching sector results:', error)
    return { sectors: [], generalTotal: 0 }
  }
}

// O custo e o ponto de equilíbrio de cada setor (PRO, com a Base de custos).
// Nulo para quem não vê a Base de custos ou as vendas de todos: o quadro some
export async function getSectorBreakEven(
  filters?: SectorReportFilters,
): Promise<SectorBreakEvenData | null> {
  const api = await apiInstance()
  try {
    const res = await api.get('/report/sales/break-even/sectors', {
      params: filters,
    })
    return res.data
  } catch {
    return null
  }
}
