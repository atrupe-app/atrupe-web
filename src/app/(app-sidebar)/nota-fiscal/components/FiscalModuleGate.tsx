'use client'

import { useState } from 'react'
import { useRouter } from '@/hooks/useRouter'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { useFiscalOnboardingStatus } from '@/hooks/useFiscalOnboardingStatus'
import { FiscalOnboardingModal } from '@/components/fiscal/FiscalOnboardingModal'
import { UpgradeFallback } from '@/components/common/UpgradeFallback'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { FeaturedIcon } from '@/components/ui/featured-icon'
import {
  IconFileInvoice,
  IconSettings,
  IconHourglass,
  IconAlertTriangle,
} from '@tabler/icons-react'
import { ICON_SIZE } from '@/components/ui/icon'

interface FiscalModuleGateProps {
  children: React.ReactNode
}

export function FiscalModuleGate({ children }: FiscalModuleGateProps) {
  const router = useRouter()
  const { hasFeature } = usePlanFeatures()
  const { needsSetup, needsFix, isPending, isLoading, pendingMessage } =
    useFiscalOnboardingStatus()
  const [modalOpen, setModalOpen] = useState(false)

  // Still loading session/status
  // Forma neutra de página (título + cartão): emenda no esqueleto da própria
  // página, sem dois carregamentos diferentes em sequência
  if (isLoading) {
    return (
      <div className="space-y-5">
        <div className="flex min-h-10 items-center">
          <Skeleton className="h-5 w-48" />
        </div>
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }

  // Módulo não contratado: a parede de módulo leva à trilha de contratação
  // (/assinatura), que oferece os módulos — a página de gestão da
  // assinatura não contrata nada. Só o titular contrata.
  if (!hasFeature('nota_fiscal')) {
    return (
      <UpgradeFallback
        kind="module"
        feature="nota_fiscal"
        title="Módulo Nota Fiscal não contratado"
        description="Para emitir e gerenciar notas fiscais, contrate o módulo Nota Fiscal na sua assinatura."
        pageTitle
      />
    )
  }

  // Module contracted but needs setup
  if (needsSetup) {
    return (
      <>
        <div className="flex flex-col items-center justify-center py-20 px-4">
          <FeaturedIcon tone="neutral" Icon={IconSettings} />
          <h2 className="type-section-title mt-6 mb-2 text-center">
            Configure seu módulo fiscal
          </h2>
          <p className="text-sm text-gray text-center max-w-md mb-6">
            Preencha os dados fiscais da sua empresa para começar a emitir notas
            fiscais.
          </p>
          <Button onClick={() => setModalOpen(true)}>
            <IconFileInvoice aria-hidden size={ICON_SIZE.md} className="mr-2" />
            Configurar agora
          </Button>
        </div>

        <FiscalOnboardingModal open={modalOpen} onOpenChange={setModalOpen} />
      </>
    )
  }

  // A ativação parou num ponto que o cliente resolve: o motivo e o formulário,
  // em vez da espera
  if (needsFix) {
    return (
      <>
        <div className="flex flex-col items-center justify-center py-20 px-4">
          <FeaturedIcon tone="error" size="lg" Icon={IconAlertTriangle} />
          <h2 className="type-section-title mt-6 mb-2 text-center">
            Módulo fiscal não foi ativado
          </h2>
          <p className="text-sm text-gray text-center max-w-md mb-6">
            {pendingMessage}
          </p>
          <Button onClick={() => setModalOpen(true)}>
            <IconFileInvoice aria-hidden size={ICON_SIZE.md} className="mr-2" />
            Corrigir e enviar de novo
          </Button>
        </div>

        <FiscalOnboardingModal open={modalOpen} onOpenChange={setModalOpen} />
      </>
    )
  }

  // Module contracted but pending activation
  if (isPending) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-4">
        <FeaturedIcon tone="neutral" size="lg" Icon={IconHourglass} />
        <h2 className="type-section-title mt-6 mb-2 text-center">
          Módulo em ativação
        </h2>
        <p className="text-sm text-gray text-center max-w-md mb-6">
          {pendingMessage}
        </p>
        <Button variant="ghost" onClick={() => router.push('/dashboard')}>
          Voltar ao painel
        </Button>
      </div>
    )
  }

  // Module is active - render children
  return <>{children}</>
}
