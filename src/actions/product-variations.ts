'use server'

// Variações simples do produto (PV-6, já no START) e preço por faixa de
// quantidade (FQ-1 a FQ-4): as rotas /product/:id/variation e
// /product/:id/price-tier da API (docs/backend/contrato-api.md, módulo 1).
// Preços em centavos por unidade comercial.

// Types
import type { PriceTier } from '@/app/(app-sidebar)/configuracoes/produtos/[id]/composicao/assembly'

// Actions
import { getItem, putItemNew } from '@/actions/_cruds'

export type ProductVariationItem = {
  id: string
  name: string
  // Nulo = vale o preço do produto. Quem não vê valores pode receber sem
  unitPrice: number | null
  hasOwnAssembly?: boolean
  hasOwnTiers?: boolean
  // Na gráfica, a variação sem preço não fica à venda (15/12/2026): o
  // servidor diz, e o orçamento não a oferece. Ausente na API antiga
  forSale?: boolean
  // O papel da variação (GR-0): a contagem de folhas lê a folha dele
  paper?: {
    id: string
    name: string
    grammage?: number | null
    sheetFormat?: string | null
    sheetWidth?: number | null
    sheetHeight?: number | null
  } | null
  // As cores de impressão (13/12/2026): "4x0", "4x1", "4x4", "1x0" ou "1x1"
  colors?: string | null
}

type ApiVariation = Omit<ProductVariationItem, 'unitPrice'> & {
  unitPrice?: number | null
}

const toVariation = (item: ApiVariation): ProductVariationItem => ({
  ...item,
  unitPrice: item.unitPrice ?? null,
})

export const getProductVariations = async ({
  productId,
}: {
  productId: string
}) => {
  const res = await getItem({ route: `/product/${productId}/variation` })
  if (!res.success) {
    return {
      success: false,
      data: [] as ProductVariationItem[],
      message: res.message,
    }
  }
  return {
    success: true,
    data: ((res.data?.data || []) as ApiVariation[]).map(toVariation),
    message: '',
  }
}

// Substitui a lista: as que vêm com id mantêm o que têm; as que ficam de fora
// saem. O preço só é gravado de quem tem a permissão de valores
export const saveProductVariations = async ({
  productId,
  variations,
}: {
  productId: string
  variations: {
    id?: string
    name: string
    unitPrice: number | null
    // Indefinido = não mexe; nulo = sem papel
    paperId?: string | null
    // Indefinido = não mexe; nulo = sem cores
    colors?: string | null
  }[]
}) => {
  const res = await putItemNew({
    route: `/product/${productId}/variation`,
    // Só os campos que a API aceita: a linha da tela traz mais
    data: {
      variations: variations.map(
        ({ id, name, unitPrice, paperId, colors }) => ({
          ...(id ? { id } : {}),
          name,
          unitPrice,
          ...(paperId !== undefined ? { paperId } : {}),
          ...(colors !== undefined ? { colors } : {}),
        }),
      ),
    },
  })
  if (!res.success) {
    return {
      success: false,
      data: [] as ProductVariationItem[],
      message: res.message,
    }
  }
  return {
    success: true,
    data: ((res.data?.data || []) as ApiVariation[]).map(toVariation),
    message: '',
  }
}

// A tabela do produto ou de uma variação. A variação sem tabela própria
// devolve a do produto, com `inherited`
export const getPriceTiers = async ({
  productId,
  variationId,
}: {
  productId: string
  variationId?: string
}) => {
  const res = await getItem({
    route: `/product/${productId}/price-tier`,
    params: variationId ? { variationId } : undefined,
  })
  if (!res.success) {
    return {
      success: false,
      data: [] as PriceTier[],
      inherited: false,
      message: res.message,
    }
  }
  return {
    success: true,
    data: ((res.data?.tiers || []) as PriceTier[]).filter(
      (tier) => typeof tier.unitPrice === 'number',
    ),
    inherited: !!res.data?.inherited,
    message: '',
  }
}

export const setPriceTiers = async ({
  productId,
  tiers,
  variationId,
  inherit,
}: {
  productId: string
  tiers: PriceTier[]
  // Na variação: grava a tabela dela, ou volta à do produto (FQ-4)
  variationId?: string
  inherit?: boolean
}) => {
  const res = await putItemNew({
    route: `/product/${productId}/price-tier`,
    data: {
      tiers: tiers.map(({ from, unitPrice }) => ({ from, unitPrice })),
      ...(variationId ? { variationId } : {}),
      ...(inherit ? { inherit } : {}),
    },
  })
  if (!res.success) {
    return { success: false, data: null, message: res.message }
  }
  return { success: true, data: null, message: '' }
}

// A tabela de preço por quantidade inteira (Maicol, 15/12/2026): uma linha
// por variação, ou a do produto sem variações, com o preço e as faixas.
// Preços em centavos por unidade de venda
export type PriceTableRow = {
  variationId: string | null
  name: string
  unitPrice: number | null
  tiers: PriceTier[]
}

export type PriceTable = {
  unitKind: string
  single: boolean
  // Produto de impressão em folha: a variação sem preço não fica à venda
  print: boolean
  minQuantity: number | null
  // O preço de venda do produto
  unitPrice: number | null
  rows: PriceTableRow[]
  // Sem tabela ainda: as quantidades do último produto tabelado
  suggestedQuantities: number[]
}

const toPriceTable = (data: PriceTable): PriceTable => ({
  ...data,
  unitPrice: data.unitPrice ?? null,
  rows: (data.rows || []).map((row) => ({
    ...row,
    unitPrice: row.unitPrice ?? null,
    tiers: (row.tiers || []).filter(
      (tier) => typeof tier.unitPrice === 'number',
    ),
  })),
  suggestedQuantities: data.suggestedQuantities || [],
})

export const getPriceTable = async ({ productId }: { productId: string }) => {
  const res = await getItem({ route: `/product/${productId}/price-table` })
  if (!res.success) {
    return { success: false, data: null, message: res.message as string }
  }
  return {
    success: true,
    data: toPriceTable(res.data as PriceTable),
    message: '',
  }
}

// A grade de custos da tabela (gráfica rápida no PRO, 18/12/2026): o custo e
// o preço sugerido de cada variação em cada quantidade, em centavos por
// unidade de venda (com fração de centavo). Sem composição ou sem a permissão
// de valores, vem indisponível e a tabela segue como sempre
export type PriceGridCell = {
  from: number
  unitCost: number
  suggestedUnitPrice: number
}
export type PriceGrid = {
  available: boolean
  rows: { variationId: string | null; cells: PriceGridCell[] }[]
}

export const getPriceGrid = async ({
  productId,
  quantities,
}: {
  productId: string
  quantities: number[]
}): Promise<PriceGrid> => {
  const empty = { available: false, rows: [] }
  if (!quantities.length) return empty
  const res = await getItem({
    route: `/product/${productId}/assembly/price-grid?quantities=${quantities.join(',')}`,
  })
  if (!res.success || !res.data) return empty
  const data = res.data as PriceGrid
  return { available: !!data.available, rows: data.rows || [] }
}

export const savePriceTable = async ({
  productId,
  minQuantity,
  rows,
}: {
  productId: string
  minQuantity: number | null
  rows: {
    variationId: string | null
    // Só na linha de variação: nulo vale o preço do produto
    unitPrice?: number | null
    tiers: PriceTier[]
  }[]
}) => {
  const res = await putItemNew({
    route: `/product/${productId}/price-table`,
    data: {
      minQuantity,
      rows: rows.map((row) => ({
        ...(row.variationId ? { variationId: row.variationId } : {}),
        ...(row.variationId && row.unitPrice !== undefined
          ? { unitPrice: row.unitPrice }
          : {}),
        tiers: row.tiers.map(({ from, unitPrice }) => ({ from, unitPrice })),
      })),
    },
  })
  if (!res.success) {
    return { success: false, data: null, message: res.message as string }
  }
  return {
    success: true,
    data: toPriceTable(res.data as PriceTable),
    message: '',
  }
}
