'use client'

import { useQuery } from '@tanstack/react-query'
import { getItem } from '@/actions/_cruds'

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

export function useFiscalOnboardingStatus() {
  const { data: queryData, isLoading } = useQuery({
    queryKey: ['fiscal-onboarding-status'],
    queryFn: async () => {
      const result = await getItem({ route: '/fiscal/onboarding/status' })
      if (!result.success) throw new Error('Failed to fetch status')
      return result.data as FiscalOnboardingStatus
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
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
  const needsFix = !!data?.corrigivelPeloCliente && !!data?.errorMessage
  const pendingMessage =
    data?.errorMessage ||
    'Seus dados foram recebidos e a configuracao esta sendo processada. Voce sera notificado quando o modulo estiver disponivel.'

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
