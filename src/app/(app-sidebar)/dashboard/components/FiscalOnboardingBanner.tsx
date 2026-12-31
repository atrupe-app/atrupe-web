'use client'

import { useEffect, useState } from 'react'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { useFiscalOnboardingStatus } from '@/hooks/useFiscalOnboardingStatus'
import { FiscalOnboardingModal } from '@/components/fiscal/FiscalOnboardingModal'
import { atenderPedidoDeAtivacaoFiscal } from '@/lib/abrir-ativacao-fiscal'
import {
  IconFileSymlink,
  IconLoader2,
  IconArrowRight,
  IconAlertTriangle,
} from '@tabler/icons-react'
import { Icon } from '@/components/ui/icon'

export function FiscalOnboardingBanner() {
  const { hasFeature } = usePlanFeatures()
  const {
    isPending,
    isActive,
    needsSetup,
    needsFix,
    isLoading,
    pendingMessage,
  } = useFiscalOnboardingStatus()
  const [modalOpen, setModalOpen] = useState(false)

  // "Configurar módulo fiscal", na aba Nota Fiscal da empresa, traz para cá já
  // com o formulário aberto
  const podeEnviar =
    !isLoading && hasFeature('nota_fiscal') && (needsSetup || needsFix)
  useEffect(() => {
    if (podeEnviar && atenderPedidoDeAtivacaoFiscal()) setModalOpen(true)
  }, [podeEnviar])

  // Don't show if fiscal module is not contracted or still loading
  // Ao aparecer depois da carga, entra suave em vez de saltar
  if (isLoading || !hasFeature('nota_fiscal')) return null

  // Don't show if module is fully active
  if (isActive) return null

  // A ativação parou num campo que o cliente corrige: dizer qual, e abrir o
  // formulário de novo, em vez de deixar o banner girando.
  if (needsFix) {
    return (
      <>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="w-full rounded-lg border border-error-200 bg-error-50 p-4 flex items-center gap-3 hover:bg-error-100 transition-colors group text-left animate-in fade-in-0 duration-fast"
        >
          <div className="flex-shrink-0 h-10 w-10 rounded-full bg-error-100 flex items-center justify-center">
            <Icon
              icon={IconAlertTriangle}
              size="md"
              className="text-error-600"
            />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-error-800">
              Módulo Nota Fiscal não foi ativado
            </p>
            <p className="text-sm text-error-600">{pendingMessage}</p>
          </div>
          <Icon
            icon={IconArrowRight}
            size="md"
            className="text-error-400 group-hover:text-error-600 transition-colors"
          />
        </button>

        <FiscalOnboardingModal open={modalOpen} onOpenChange={setModalOpen} />
      </>
    )
  }

  if (isPending) {
    return (
      <div className="rounded-lg border border-warning-200 bg-warning-50 p-4 flex items-center gap-3 animate-in fade-in-0 duration-fast">
        <div className="flex-shrink-0 h-10 w-10 rounded-full bg-warning-100 flex items-center justify-center">
          <Icon
            icon={IconLoader2}
            size="md"
            className="text-warning-600 animate-spin"
          />
        </div>
        <div className="flex-1">
          <p className="text-sm font-semibold text-warning-800">
            Módulo Nota Fiscal em configuração
          </p>
          <p className="text-sm text-warning-600">{pendingMessage}</p>
        </div>
      </div>
    )
  }

  if (needsSetup) {
    return (
      <>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="w-full rounded-lg border border-brand-200 bg-brand-50 p-4 flex items-center gap-3 hover:bg-brand-100 transition-colors group text-left animate-in fade-in-0 duration-fast"
        >
          <div className="flex-shrink-0 h-10 w-10 rounded-full bg-brand-100 flex items-center justify-center">
            <Icon icon={IconFileSymlink} size="md" className="text-brand-600" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-brand-800">
              Configure seu módulo Nota Fiscal
            </p>
            <p className="text-sm text-brand-600">
              Preencha os dados fiscais da sua empresa para ativar a emissão de
              notas.
            </p>
          </div>
          <Icon
            icon={IconArrowRight}
            size="md"
            className="text-brand-400 group-hover:text-brand-600 transition-colors"
          />
        </button>

        <FiscalOnboardingModal open={modalOpen} onOpenChange={setModalOpen} />
      </>
    )
  }

  return null
}
