import { getDataOld } from '@/actions/_cruds'
import { useQuery } from '@tanstack/react-query'

export interface IProductGroup {
  id: string
  name: string
}

export interface IProductGroupWithSector {
  sector: string
  sectorId: string
  groups: {
    id: string
    name: string
    // A lista vem com os inativos: quem mostra para escolher tira
    isActive?: boolean
  }[]
}

/**
 * Os grupos que se oferecem para escolher: só os ativos (Maicol,
 * 30/12/2026). O grupo que já está escolhido continua na lista mesmo
 * inativo, para o campo não aparecer vazio.
 */
export const offeredGroups = <T extends { id: string; isActive?: boolean }>(
  groups: T[] | undefined,
  chosenId?: string | null,
) =>
  (groups ?? []).filter(
    (group) => group.isActive !== false || group.id === chosenId,
  )

async function fetchData(): Promise<IProductGroup[]> {
  const data = await getDataOld({
    route: 'ProductGroupRoute',
    perPage: '999999',
  })
  return data?.data
}

export function useProductGroup() {
  const { data, isError, isLoading } = useQuery({
    queryKey: ['product-group-list'],
    queryFn: fetchData,
    staleTime: Infinity,
  })
  return { data, isError, isLoading }
}

async function fetchDataWithSector(): Promise<IProductGroupWithSector[]> {
  const data = await getDataOld({
    route: 'productGroupTotalsRouteBySector',
    perPage: '999999',
  })
  return data?.data
}

export function useProductGroupWithSector() {
  const { data, isError, isLoading } = useQuery({
    queryKey: ['product-group-list'],
    queryFn: fetchDataWithSector,
    staleTime: Infinity,
  })
  return { data, isError, isLoading }
}
