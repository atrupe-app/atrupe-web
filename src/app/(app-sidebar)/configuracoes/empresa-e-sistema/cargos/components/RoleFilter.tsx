'use client'

// Next
import { useSearchParams } from 'next/navigation'
import { useRouter } from '@/hooks/useRouter'

// Components
import { SelectBasic } from '@/components/common/form/FormSelect'

// Lib
import { updateFilterParam } from '@/lib/filter-utils'

// Types
import type { SearchParamsType } from '@/types/coreTypes'
import type { ListRoleDataType } from '@/types/settings/role'

// Actions
import { getDataOld } from '@/actions/_cruds'

// Third-party
import { useQuery } from '@tanstack/react-query'

/** Filtra a lista por um cargo (Maicol, 29/12/2026). */
export function RoleFilter({ searchParams }: SearchParamsType) {
  const router = useRouter()
  const params = useSearchParams()

  // Todos os cargos da empresa, e não só os da página aberta. A chave começa
  // por "role-list": criar, editar e excluir um cargo atualiza as opções
  const { data } = useQuery({
    staleTime: Infinity,
    queryKey: ['role-list', 'filtro'],
    queryFn: () => getDataOld({ route: 'roleRoute', perPage: '9999' }),
  })

  const groups: ListRoleDataType[] = data?.data || []
  const roles = groups.flatMap((group) =>
    group.roles.map((role) => ({ ...role, sector: group.sector.name })),
  )
  const timesUsed = new Map<string, number>()
  roles.forEach((role) =>
    timesUsed.set(role.name, (timesUsed.get(role.name) || 0) + 1),
  )

  // O setor só acompanha o nome quando dois setores têm um cargo igual
  const options = roles
    .map((role) => ({
      value: role.id,
      label:
        (timesUsed.get(role.name) || 0) > 1
          ? `${role.name} · ${role.sector}`
          : role.name,
    }))
    .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'))

  return (
    <SelectBasic
      name="cargo"
      label="Cargo"
      className="w-full sm:w-[220px]"
      options={[{ value: 'all', label: 'Todos' }, ...options]}
      value={searchParams?.roleId || 'all'}
      onChange={(value) =>
        updateFilterParam('roleId', String(value), { router, params })
      }
    />
  )
}
