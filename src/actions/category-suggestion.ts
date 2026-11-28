'use server'

// A categoria sugerida do lançamento (área 11 §8.3, AF-1 e AF-2): sai do
// histórico da empresa, sem o modelo e sem gastar a cota da IA.

import { createItemNew, getItem } from '@/actions/_cruds'

export type CategorySuggestion = {
  suggestion: {
    natureId: string
    natureName: string | null
    subCategoryId: string | null
    subCategoryName: string | null
  } | null
  confidence: 'HIGH' | 'LOW'
  similar: number
  byParty: boolean
}

export const getCategorySuggestion = async (params: {
  type: 'payable' | 'receivable'
  description?: string
  partyId?: string
}) => {
  const res = await getItem({
    route: '/financial/nature/suggestion',
    params: {
      type: params.type,
      ...(params.description ? { description: params.description } : {}),
      ...(params.partyId ? { partyId: params.partyId } : {}),
    },
  })
  return res.success ? (res.data as CategorySuggestion) : null
}

// Os lançamentos sem categoria, com a sugestão de cada um (AF-4)
export type UncategorizedEntry = {
  type: 'payable' | 'receivable'
  id: string
  description: string | null
  amount: number | null
  date: string
  party: string | null
  suggestion: CategorySuggestion['suggestion']
  confidence: 'HIGH' | 'LOW'
  similar: number
}

export const getUncategorizedEntries = async () => {
  const res = await getItem({
    route: '/financial/nature/suggestion/uncategorized',
  })
  return res.success
    ? (res.data as { total: number; data: UncategorizedEntry[] })
    : { total: 0, data: [] as UncategorizedEntry[] }
}

export const applyCategories = async (
  items: {
    type: 'payable' | 'receivable'
    id: string
    natureId: string
    subCategoryId: string | null
  }[],
) => {
  const res = await createItemNew({
    route: '/financial/nature/suggestion/apply',
    data: { items },
  })
  return {
    success: res.success,
    applied: (res.data?.applied as number) ?? 0,
    message: res.message as string,
  }
}
