'use client'

// React
import { useRouter } from '@/hooks/useRouter'

// Types
import type { SearchParamsType } from '@/types/coreTypes'
import { SortSelectorField } from '@/components/common/form/global-inputs/SortSelectField'
import { OrigemFilter } from '@/app/(app-sidebar)/admin/components/OrigemDoCadastro'
import {
  ORDENS_DAS_CONTAS,
  ordemMarcada,
} from '@/app/(app-sidebar)/admin/components/ultimo-acesso'

export function Filter({ searchParams }: SearchParamsType) {
  const router = useRouter()

  const searchParamsObject = new URLSearchParams(searchParams)
  const params = new URLSearchParams(searchParamsObject.toString())

  const handleSort = (key: string, value: string) => {
    if (!value || value === 'default') {
      params.delete(key)
    } else {
      params.set(key, value)
    }

    // Outra ordem começa da primeira página.
    params.delete('page')

    router.push(`?${params.toString()}`)
  }

  return (
    <>
      <SortSelectorField
        name="sort"
        width="w-[300px]"
        options={ORDENS_DAS_CONTAS}
        value={ordemMarcada(searchParams?.sort)}
        onChange={(value) => handleSort('sort', value)}
      />
      <OrigemFilter searchParams={searchParams} />
    </>
  )
}
