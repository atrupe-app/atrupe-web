'use server'

// A categoria sugerida do lançamento (área 11 §8.3, AF-1 e AF-2): sai do
// histórico da empresa, sem o modelo e sem gastar a cota da IA.

import { getItem } from '@/actions/_cruds'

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
