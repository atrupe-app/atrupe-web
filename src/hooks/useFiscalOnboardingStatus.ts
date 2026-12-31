'use client'

import { useQuery } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { getItem } from '@/actions/_cruds'
import { guardarNaAba, useGuardadoNaAba } from '@/lib/guardado-na-aba'

interface FiscalOnboardingStatus {
  status:
    | 'NOT_STARTED'
    | 'PENDING'
    | 'PROVISIONING'
    | 'ACTIVE'
    | 'PENDING_REVIEW'
    | 'REJECTED'
  hasConfig: boolean
  createdAt?: string
  errorMessage?: string
  /** A pendência depende de um campo do formulário, não da equipe Atrupe. */
  corrigivelPeloCliente?: boolean
}

const PRAZO = 1000 * 60 * 5 // 5 minutos
const QUERY_KEY = ['fiscal-onboarding-status']

export function useFiscalOnboardingStatus() {
  const { data: session } = useSession()
  const dono =
    session?.user?.employeeId &&
    `${session.user.employeeId}:${session.company?.id}`
  // Guardado na aba (B2): a página carregada de novo não pede outra vez
  const pronto = useGuardadoNaAba(QUERY_KEY, 'situacao-fiscal', dono, PRAZO)

  const { data: queryData, isLoading } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: async () => {
      const result = await getItem({ route: '/fiscal/onboarding/status' })
      if (!result.success) throw new Error('Failed to fetch status')
      if (dono) guardarNaAba('situacao-fiscal', dono, result.data)
      return result.data as FiscalOnboardingStatus
    },
    enabled: pronto,
    staleTime: PRAZO,
    retry: false, // Don't retry if it fails
    refetchOnWindowFocus: false,
  })

  const data = queryData || null

  const isPending =
    data?.status === 'PENDING' ||
    data?.status === 'PROVISIONING' ||
    data?.status === 'PENDING_REVIEW'

  const isActive = data?.status === 'ACTIVE' && data?.hasConfig
  const needsSetup = data?.status === 'NOT_STARTED'

  // O motivo da pendência vem do backend já em português e sem detalhe
  // técnico. Trocá-lo por "aguarde" deixava o cliente num banner girando sem
  // saber que bastava corrigir um campo do próprio cadastro.
  //
  // O pedido encerrado sem ativar (REJECTED: a troca de CNPJ da empresa fecha
  // o que estava em curso) também volta para o cliente, que envia de novo.
  const isRejected = data?.status === 'REJECTED' && !data?.hasConfig
  const needsFix =
    isRejected || (!!data?.corrigivelPeloCliente && !!data?.errorMessage)
  const pendingMessage =
    data?.errorMessage ||
    (isRejected
      ? 'O pedido de ativação foi encerrado sem ativar o módulo. Confira os dados da empresa e envie de novo.'
      : 'Seus dados foram recebidos e a configuracao esta sendo processada. Voce sera notificado quando o modulo estiver disponivel.')

  return {
    data,
    isLoading,
    isPending,
    isActive,
    needsSetup,
    needsFix,
    pendingMessage,
  }
}
