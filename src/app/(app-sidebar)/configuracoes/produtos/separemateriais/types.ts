// Tipos da tela Separar materiais (rotas /material/from-product da API).

import type { MaterialUnit } from '../materiais/types'

/** Por que o produto não pode virar material */
export type SeparateBlock =
  | 'SECTOR_BASE'
  | 'SERVICE'
  | 'OUTSOURCED'
  | 'RENTAL'
  | 'PRINT'
  | 'COMPOSITION'
  | 'PART'
  | 'VARIATIONS'
  | 'UNITS'

/** Por que um dos marcados ficou onde estava, ao gravar */
export type SeparateSkipReason =
  | SeparateBlock
  | 'INACTIVE'
  | 'NOT_SEPARATED'
  | 'SECTOR_INACTIVE'

export type SeparateSkipped = {
  id: string
  name: string
  reason: SeparateSkipReason
}

export type SeparateProduct = {
  id: string
  name: string
  code: string | null
  sectorId: string
  sector: string
  categoryId: string
  category: string
  unit: MaterialUnit
  // Centavos na unidade do material. Nulo = sem preço, ou sem a permissão de
  // valores
  price: number | null
  // Orçamentos em aberto com o produto: com ele inativo, não são aprovados
  openQuotations: number
  // O material de mesmo nome e unidade que a empresa já tem
  material: { id: string; code: string } | null
  block: SeparateBlock | null
}

/** O que mudou ao gravar a seleção, somando os envios */
export type SeparateResult = {
  // Quantos trocaram de lugar
  done: number
  // Ao voltar para Produtos: os materiais que ficaram, por já terem uso
  kept: number
  skipped: SeparateSkipped[]
}
