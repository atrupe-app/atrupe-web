'use client'

// A aprovação que ficou pela metade (Maicol, 29/12/2026). A venda é aprovada
// de uma vez; o que vem depois (etapas de produção, tarefas do gerenciador,
// conta do terceirizado) pode falhar sem desfazer a venda. Antes a falha
// ficava só no registro do servidor e a ordem tinha um botão fixo de
// reprocessar. Agora o servidor guarda o que faltou, tenta de novo sozinho, e
// esta faixa só aparece enquanto houver pendência: diz o que falta, o motivo,
// e deixa tentar na hora.

// React
import { useState } from 'react'

// UI
import { AlertBanner } from '@/components/ui/alert-banner'
import { Button } from '@/components/ui/button'

// Components
import { toast } from 'sonner'
import { PermissionGate } from '@/components/common/PermissionGate'

// Icons
import { IconAlertTriangle, IconRefresh } from '@tabler/icons-react'

// Hooks
import { useQueryClient } from '@tanstack/react-query'
import { usePlanErrorToast } from '@/hooks/usePlanErrorToast'

// Actions
import { createItemNew } from '@/actions/_cruds'

// Types
import type { ApprovalPending } from '@/types/sales/quotation'

const STEPS: Record<string, string> = {
  order: 'ordem de serviço',
  deliverySchedule: 'agenda de entrega',
  receivables: 'contas a receber',
  payables: 'contas a pagar',
  productionStages: 'etapas de produção',
  snapshots: 'registro da composição',
  outsourcedPayables: 'conta do terceirizado',
  productionProject: 'tarefas do gerenciador de produção',
  redoCarryOver: 'etapas já feitas na ordem anterior',
}

interface ReprocessResult {
  orderId: string
  created: string[]
  failed: { step: string; message: string }[]
}

export function ApprovalPendingBanner({
  quotationId,
  pending,
}: {
  quotationId: string
  pending?: ApprovalPending | null
}) {
  const [isLoading, setIsLoading] = useState(false)
  const queryClient = useQueryClient()
  const { notifyActionError } = usePlanErrorToast()

  const failed = pending?.failed ?? []
  if (!failed.length) return null

  const retry = async () => {
    setIsLoading(true)
    const result = await createItemNew({
      route: `/sale/quotation/${quotationId}/approve/reprocess`,
    })
    setIsLoading(false)

    if (!result.success) {
      notifyActionError(result)
      return
    }

    const { failed: again = [] } = (result.data ?? {}) as ReprocessResult
    queryClient.invalidateQueries()

    if (again.length) {
      toast.error(
        `Ainda não foi possível completar: ${again
          .map((failure) => failure.message)
          .join('; ')}`,
      )
    } else {
      toast.success('Ordem completada.')
    }
  }

  return (
    <AlertBanner
      variant="warning"
      icon={IconAlertTriangle}
      className="rounded-lg border"
      title="Esta ordem ainda não foi completada"
      description={
        <>
          {failed.map((failure) => (
            <span key={failure.step} className="block">
              Faltou criar: {STEPS[failure.step] ?? failure.step}. Motivo:{' '}
              {failure.message}
            </span>
          ))}
          <span className="block">
            O sistema tenta de novo sozinho. Se o motivo for um cadastro,
            corrija e use Tentar agora.
          </span>
        </>
      }
      action={
        <PermissionGate
          permissions={['sale:order:create', 'sale:quotation:edit']}
        >
          <Button
            type="button"
            size="sm"
            variant="neutralOutline"
            LeftIcon={IconRefresh}
            isLoading={isLoading}
            onClick={retry}
          >
            Tentar agora
          </Button>
        </PermissionGate>
      }
    />
  )
}
