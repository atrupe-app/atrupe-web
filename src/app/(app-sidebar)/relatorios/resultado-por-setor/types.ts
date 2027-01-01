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
