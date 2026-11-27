// Types for Sector Report (Resultado por Setor)

export interface SectorResult {
  id: string
  name: string
  icon: string
  value: number
  // Setor inativado depois da venda: aparece quando teve venda no período
  isActive?: boolean
  isGeneral?: boolean
}

export interface SectorReportData {
  sectors: SectorResult[]
  generalTotal: number
}
