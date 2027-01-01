// Types for Sector Report (Resultado por Setor)

export interface SectorResult {
  id: string
  name: string
  icon: string
  value: number
  // Setor inativado depois da venda: aparece quando teve venda no período
  isActive?: boolean
  isGeneral?: boolean
  // O custo gravado nas vendas e o que sobra (01/01/2027): a API só manda
  // com a base de custos no plano e a permissão do resultado da venda
  cost?: number
  result?: number
}

export interface SectorReportData {
  sectors: SectorResult[]
  generalTotal: number
  generalCost?: number
  generalResult?: number
}

// O custo e o ponto de equilíbrio de cada setor, no modelo do relatório de
// custos do legado (Maicol, 01/01/2027): GET /report/sales/break-even/sectors
export interface SectorBreakEven {
  status: 'OK' | 'NO_COSTS' | 'CHARGES_TOO_HIGH'
  monthlyRequired: number | null
  periodRequired: number | null
  missing: number | null
  reachedPercent: number | null
}

export interface SectorBreakEvenRow {
  id: string
  name: string
  nature: 'PRODUCTIVE' | 'ADMINISTRATIVE'
  // As quatro origens do custo do setor na Base de custos; nulo = sem custo
  labor: number | null
  assets: number | null
  depreciation: number | null
  other: number | null
  ownCost: number | null
  // O administrativo recebido no rateio, com o percentual
  percentage: number
  receivedCost: number | null
  totalCost: number | null
  sold: number
  // O setor administrativo não tem ponto: o custo dele é o que os
  // produtivos recebem
  breakEven: SectorBreakEven | null
}

export interface SectorBreakEvenData {
  referenceMonth: string
  startDate: string
  endDate: string
  days: number
  months: number | null
  chargesPercent: number
  isDistributing: boolean
  sectors: SectorBreakEvenRow[]
}
