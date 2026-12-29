'use server'

// Separar materiais (23/12/2026): passa para Materiais o que veio do sistema
// antigo como produto, e volta atrás. Rotas /material/from-product da API.

// Types
import type {
  SeparateProduct,
  SeparateResult,
} from '@/app/(app-sidebar)/configuracoes/produtos/separemateriais/types'

// Actions
import { createItemNew, getItem } from '@/actions/_cruds'

// A lista vem em páginas de até 100 (teto da API), e a tela mostra tudo
// junto para marcar. O limite é uma proteção, como em Materiais: o que passar
// dele aparece quando os primeiros saírem da lista
const PAGE_SIZE = 100
const MAX_PAGES = 30

// A API grava até 500 por vez, numa transação só
const BATCH = 500

type ApiProduct = Omit<SeparateProduct, 'price'> & { price?: number | null }

/** Os produtos ativos ou, com `separated`, os que já foram para Materiais. */
export const getSeparateProducts = async ({
  separated,
}: {
  separated: boolean
}) => {
  const data: SeparateProduct[] = []
  let total = 0
  for (let page = 1; page <= MAX_PAGES; page++) {
    const res = await getItem({
      route: '/material/from-product',
      params: {
        page: String(page),
        limit: String(PAGE_SIZE),
        separated: String(separated),
      },
    })
    if (!res.success) {
      return {
        success: false,
        data: [] as SeparateProduct[],
        total: 0,
        message: res.message,
        planError: res.planError,
      }
    }
    data.push(
      ...((res.data?.data || []) as ApiProduct[]).map((product) => ({
        ...product,
        price: product.price ?? null,
      })),
    )
    total = res.data?.total ?? data.length
    if (page >= (res.data?.lastPage || 1)) break
  }
  return { success: true, data, total, message: '' }
}

// Envia a seleção em partes. Se uma falha, as anteriores já valeram: o
// resultado diz quantos foram, junto com o erro
const sendInBatches = async (
  route: string,
  productIds: string[],
  extra: { directSale?: boolean } = {},
) => {
  const result: SeparateResult = { done: 0, kept: 0, skipped: [] }
  for (let start = 0; start < productIds.length; start += BATCH) {
    const res = await createItemNew({
      route,
      data: { productIds: productIds.slice(start, start + BATCH), ...extra },
    })
    if (!res.success) {
      return {
        success: false,
        data: result,
        message: res.message,
        planError: res.planError,
      }
    }
    result.done += res.data?.moved ?? res.data?.restored ?? 0
    result.kept += res.data?.kept ?? 0
    result.skipped.push(...(res.data?.skipped ?? []))
  }
  return { success: true, data: result, message: '' }
}

export const moveToMaterials = async ({
  productIds,
  directSale,
}: {
  productIds: string[]
  directSale: boolean
}) => sendInBatches('/material/from-product', productIds, { directSale })

export const moveBackToProducts = async ({
  productIds,
}: {
  productIds: string[]
}) => sendInBatches('/material/from-product/undo', productIds)
