'use client'

// A categoria já vem preenchida (área 11 §8.3, AF-1 e AF-2; Maicol,
// 28/11/2026): o sistema olha os lançamentos que a empresa já classificou,
// pela descrição e pelo fornecedor ou cliente. Com confiança alta, preenche
// a natureza e a categoria e a pessoa só confirma; com confiança baixa,
// mostra a sugestão para clicar. Só age com a natureza vazia: o que a pessoa
// escolheu não é trocado, e quem troca o preenchido não recebe de novo.

import { useEffect, useRef, useState } from 'react'
import { useFormContext } from 'react-hook-form'
import { useQuery } from '@tanstack/react-query'

import { getCategorySuggestion } from '@/actions/category-suggestion'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'

interface Props {
  type: 'payable' | 'receivable'
  // O campo do fornecedor ou do cliente no formulário
  partyField: string
}

export function CategorySuggestionHint({ type, partyField }: Props) {
  const { watch, setValue } = useFormContext()
  const description = useDebouncedValue(
    String(watch('description') ?? '').trim(),
    600,
  )
  // O campo do cliente ou fornecedor guarda { value, label } no formulário
  const party = watch(partyField) as string | { value?: string } | null
  const partyId = typeof party === 'string' ? party : String(party?.value ?? '')
  const natureId = String(watch('natureId') ?? '')
  const subCategoryId = String(watch('subCategoryId') ?? '')
  const filled = useRef<string | null>(null)
  const [dismissed, setDismissed] = useState(false)

  const { data } = useQuery({
    enabled: !dismissed && (description.length >= 3 || !!partyId),
    queryKey: ['category-suggestion', type, description, partyId],
    queryFn: () =>
      getCategorySuggestion({
        type,
        description: description.length >= 3 ? description : undefined,
        partyId: partyId || undefined,
      }),
    staleTime: 60_000,
  })
  const suggestion = data?.suggestion ?? null
  const current = `${natureId}|${subCategoryId}`

  const apply = () => {
    if (!suggestion) return
    filled.current = `${suggestion.natureId}|${suggestion.subCategoryId ?? ''}`
    setValue('natureId', suggestion.natureId, { shouldDirty: true })
    setValue('subCategoryId', suggestion.subCategoryId ?? '', {
      shouldDirty: true,
    })
  }

  // Confiança alta e natureza vazia: já preenche
  useEffect(() => {
    if (dismissed || natureId || !suggestion) return
    if (data?.confidence === 'HIGH') apply()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [suggestion?.natureId, suggestion?.subCategoryId, data?.confidence])

  // Quem troca o que foi preenchido não recebe outra sugestão
  useEffect(() => {
    if (filled.current && natureId && current !== filled.current) {
      setDismissed(true)
    }
  }, [current, natureId])

  if (dismissed || !suggestion) return null

  const name = [suggestion.natureName, suggestion.subCategoryName]
    .filter(Boolean)
    .join(' › ')
  const similar = data?.similar ?? 0

  if (filled.current && current === filled.current) {
    return (
      <p className="w-full text-xs text-gray">
        Natureza e categoria preenchidas pelo histórico ({similar} parecidos).
        Troque se não for.
      </p>
    )
  }
  if (natureId) return null
  return (
    <p className="w-full text-xs text-gray">
      Sugestão pelo histórico ({similar} parecidos):{' '}
      <button
        type="button"
        className="font-medium text-primary-700 underline"
        onClick={apply}
      >
        {name}
      </button>
    </p>
  )
}
