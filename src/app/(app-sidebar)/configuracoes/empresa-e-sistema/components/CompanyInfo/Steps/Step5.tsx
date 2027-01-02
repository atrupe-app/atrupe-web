'use client'

import Link from 'next/link'

// Components
import { FormInput } from '@/components/common/form/FormInput'

// Icons
import {
  IconArrowRight,
  IconReceipt,
  IconSettings,
  IconClock,
  IconAlertTriangle,
} from '@tabler/icons-react'
import { Icon } from '@/components/ui/icon'

// UI
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

// Hooks
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { useFiscalOnboardingStatus } from '@/hooks/useFiscalOnboardingStatus'
import { FeaturedIcon } from '@/components/ui/featured-icon'
import { pedirAtivacaoFiscal } from '@/lib/abrir-ativacao-fiscal'

export function Step5() {
  const { hasFeature } = usePlanFeatures()
  const hasFiscalModule = hasFeature('nota_fiscal')
  const { data, isLoading, isActive, isPending, needsFix, pendingMessage } =
    useFiscalOnboardingStatus()

  // Loading state
  if (isLoading) {
    return (
      // Mesmo formato do conteúdo do passo: ícone, título, texto e botão
      <div className="flex flex-col items-center justify-center gap-5 py-10">
        <Skeleton className="size-14 rounded-full" />
        <div className="flex flex-col items-center gap-2">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-10 w-40" />
      </div>
    )
  }

  // Sem módulo contratado → CTA de contratação
  if (!hasFiscalModule) {
    return (
      <div className="flex flex-col items-center justify-center py-10 gap-5 text-center">
        <FeaturedIcon tone="brand" size="lg" Icon={IconReceipt} />
        <div className="space-y-1">
          <h3 className="type-card-title">Módulo Fiscal não contratado</h3>
          <p className="text-sm text-gray-500 max-w-xs mx-auto">
            Para emitir NF-e, NFS-e e NFC-e, ative o módulo fiscal no seu plano.
          </p>
        </div>
        <Button type="button" RightIcon={IconArrowRight} asChild>
          <Link href="/configuracoes/empresa-e-sistema/assinatura">
            Ver planos e módulos
          </Link>
        </Button>
      </div>
    )
  }

  // A ativação parou num ponto que o cliente resolve: o motivo e o caminho
  if (needsFix) {
    return (
      <div className="flex flex-col items-center justify-center py-10 gap-5 text-center">
        <FeaturedIcon tone="error" size="lg" Icon={IconAlertTriangle} />
        <div className="space-y-1">
          <h3 className="type-card-title">Módulo fiscal não foi ativado</h3>
          <p className="text-sm text-gray-500 max-w-sm mx-auto">
            {pendingMessage}
          </p>
        </div>
        <Button
          type="button"
          variant="neutralOutline"
          RightIcon={IconArrowRight}
          asChild
        >
          <Link href="/dashboard" onClick={pedirAtivacaoFiscal}>
            Corrigir e enviar de novo
          </Link>
        </Button>
      </div>
    )
  }

  // Módulo contratado mas pendente/não configurado
  if (!isActive) {
    return (
      <div className="flex flex-col items-center justify-center py-10 gap-5 text-center">
        <FeaturedIcon tone="warning" size="lg" Icon={IconClock} />
        <div className="space-y-1">
          <h3 className="type-card-title">
            {isPending
              ? 'Configuração em andamento'
              : 'Módulo Fiscal não configurado'}
          </h3>
          <p className="text-sm text-gray-500 max-w-xs mx-auto">
            {isPending
              ? data?.errorMessage ||
                'Seus dados foram enviados e estão sendo processados. Em breve o módulo será ativado.'
              : 'Inicie a configuração do módulo fiscal.'}
          </p>
        </div>
        {!isPending && (
          <Button
            type="button"
            variant="neutralOutline"
            RightIcon={IconArrowRight}
            asChild
          >
            <Link href="/dashboard" onClick={pedirAtivacaoFiscal}>
              Configurar módulo fiscal
            </Link>
          </Button>
        )}
      </div>
    )
  }

  // Módulo ativo → CNAE + IE + IM + link para emissores
  return (
    <div className="space-y-6">
      {/* Dados fiscais cadastrais */}
      <div>
        <p className="text-sm font-medium text-gray-700 mb-3">Dados fiscais</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <FormInput
            name="fiscal.cnae"
            label="CNAE"
            placeholder="Ex: 4642701"
            width="sm:col-span-1"
          />
          <FormInput
            name="general.stateRegistration"
            label="Inscrição Estadual (IE)"
            placeholder="Opcional"
            width="sm:col-span-1"
          />
          <FormInput
            name="general.municipalRegistration"
            label="Inscrição Municipal (IM)"
            placeholder="Opcional"
            width="sm:col-span-1"
          />
        </div>
      </div>

      {/* Link para configurações do emissor */}
      <div className="rounded-lg border border-brand-100 bg-brand-50 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-full bg-brand-100 flex items-center justify-center shrink-0">
            <Icon icon={IconSettings} size="sm" className="text-brand-700" />
          </div>
          <div>
            <p className="text-sm font-semibold text-brand-900">
              Configurações do Emissor
            </p>
            <p className="text-xs text-brand-700 mt-0.5">
              Séries, ambiente, certificado digital, CFOP e outras configurações
              fiscais
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="neutralOutline"
          size="sm"
          RightIcon={IconArrowRight}
          className="shrink-0"
          asChild
        >
          <Link href="/configuracoes/nota-fiscal/emissores">
            Gerenciar Emissor
          </Link>
        </Button>
      </div>
    </div>
  )
}
