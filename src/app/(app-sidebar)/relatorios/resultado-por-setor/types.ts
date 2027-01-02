// Types for Sector Report (Resultado por Setor)

// A venda e o custo de uma parte, em centavos
export interface SectorPortion {
  value: number
  cost: number
}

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
  // A venda e o custo por natureza, como no legado: o trabalho do setor
  // (máquina e mão de obra), o material e o terceirizado
  work?: SectorPortion
  material?: SectorPortion
  outsourced?: SectorPortion
  // Quanto da venda do setor está sem custo conhecido (02/01/2027): vem
  // junto com o custo. O servidor antigo não manda
  unknownCostValue?: number
}

export interface SectorReportData {
  sectors: SectorResult[]
  generalTotal: number
  generalCost?: number
  generalResult?: number
  generalUnknownCostValue?: number
  generalWork?: SectorPortion
  generalMaterial?: SectorPortion
  generalOutsourced?: SectorPortion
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
  // O que o setor cobrou pelo próprio trabalho (máquina e mão de obra): é
  // com ele que o ponto de equilíbrio compara
  sold: number
  work: SectorPortion
  // O material e o terceirizado vendidos pelo setor, à parte
  material: SectorPortion
  outsourced: SectorPortion
  soldTotal: number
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
  // A empresa inteira, para as barras de despesas e receitas: o custo do
  // mês da Base de custos, tudo o que foi vendido no período e o custo do
  // material e do terceirizado gravado nessas vendas. Em centavos
  company: {
    fixedCost: number
    sold: number
    materialCost: number
    outsourcedCost: number
  }
  sectors: SectorBreakEvenRow[]
}
