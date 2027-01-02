// Types for Products Sold Report

export interface ProductSold {
  // Nulo no material de venda direta e no item montado na hora (Fase 4.4)
  productId: string | null
  // Produto, Material ou Item montado
  type?: string
  name: string
  quantity: number
  /** Unidade comercial vinda do backend: M2, UN, M, KG… */
  unit: string
  value: number
  // O custo gravado nas vendas e o que sobra (01/01/2027): a API só manda
  // com a base de custos no plano e a permissão do resultado da venda
  cost?: number
  result?: number
  // Quanto da venda está sem custo conhecido (02/01/2027): vem junto com o
  // custo. O servidor antigo não manda
  unknownCostValue?: number
}

export interface ProductsSoldData {
  products: ProductSold[]
  totalValue: number
  totalCost?: number
  totalResult?: number
  totalUnknownCostValue?: number
}
