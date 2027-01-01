'use client'

// A empresa da conta nas perguntas de dados e de logo, e o que muda no
// sistema quando ela é gravada: o nome e a logo do menu vêm da sessão.

import { useQuery } from '@tanstack/react-query'

import { getData, updateItemNew } from '@/actions/_cruds'
import type { ICompanyData } from '@/app/(app-sidebar)/configuracoes/empresa-e-sistema/components/CompanyInfo/schema'
import { ACCOUNT_SETUP_KEY } from '@/hooks/useAccountSetup'
import { usePlanErrorToast } from '@/hooks/usePlanErrorToast'
import { useRouter } from '@/hooks/useRouter'
import { useSessionUpdate } from '@/lib/sessao-em-fila'

interface CompanyChange {
  general?: {
    name: string
    legalName: string
    cnpj: string
    phone: string
    email: string
  }
  // A API grava o endereço inteiro: os sete campos vão sempre juntos
  address?: {
    zipcode: string
    state: string
    city: string
    neighborhood: string
    street: string
    number: string
    complement: string
  }
  personalization?: { logoUrl: string }
}

export function useSetupCompany() {
  const router = useRouter()
  const updateSession = useSessionUpdate()
  const { notifyActionError } = usePlanErrorToast()

  const { data, isLoading, refetch } = useQuery({
    queryKey: [ACCOUNT_SETUP_KEY, 'company'],
    queryFn: async () => {
      const res = await getData({ route: '/company', perPage: '999999' })
      if (!Array.isArray(res.data)) return null
      const companies = res.data as ICompanyData[]
      return companies.find((item) => item.principal) ?? companies[0] ?? null
    },
    refetchInterval: false,
    refetchOnWindowFocus: false,
    retry: false,
  })

  // Falso quando a API recusou: o aviso já saiu
  async function save(change: CompanyChange) {
    if (!data) return false
    const res = await updateItemNew({
      route: `/company/${data.id}`,
      data: change,
    })
    if (!res.success) {
      notifyActionError(res)
      return false
    }
    // A gravação já valeu: sem a sessão nova, o menu só muda no próximo acesso
    await updateSession({
      company: {
        ...(change.general && {
          name: change.general.name,
          legalName: change.general.legalName,
        }),
        ...(change.personalization && { logo: change.personalization.logoUrl }),
      },
    }).catch(() => null)
    router.refresh()
    return true
  }

  return { company: data ?? null, isLoading, refetch, save }
}
