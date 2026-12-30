'use client'

// A locação na ordem de serviço (área 14; Maicol, 28/11/2026): o contrato e
// o Renovar. Renovar abre um orçamento novo com os mesmos itens, e a locação
// com o mesmo período a partir do dia seguinte ao fim; o pagamento é
// definido no orçamento novo, como em toda venda. Usa o duplicar orçamento,
// que continua como está: o duplicar comum não leva as datas.

import { useState } from 'react'
import { toast } from 'sonner'
import { IconFileDescription, IconRefresh } from '@tabler/icons-react'

import { CustomButton } from '@/components/common/CustomButton'
import { PermissionGate } from '@/components/common/PermissionGate'
import { createItemNew } from '@/actions/_cruds'
import { useRouter } from '@/hooks/useRouter'
import { usePlanErrorToast } from '@/hooks/usePlanErrorToast'
import type { OrderType } from '@/types/sales/order'

export function RentalActions({ data }: { data: OrderType }) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const { notifyActionError } = usePlanErrorToast()

  const quotationId = data?.quotation?.id
  const rentals = (data?.quotation?.quotationItems ?? []).filter(
    (item) => item.rental,
  )
  if (!quotationId || !rentals.length) return null

  const canRenew =
    data.status !== 'CANCELED' && rentals.some((item) => item.rental?.end)

  const renew = async () => {
    setIsLoading(true)
    const result = await createItemNew({
      route: `/sale/quotation/${quotationId}/duplicate`,
      data: { renewRental: true },
    })
    setIsLoading(false)
    if (!result.success) {
      notifyActionError(result)
      return
    }
    toast.success(
      'Orçamento da renovação aberto: confira o período e defina o pagamento.',
    )
    router.push(`/vendas/orcamentos/${result.data.id}`)
  }

  return (
    <>
      <PermissionGate permissions={['sale:quotation:view']}>
        <CustomButton
          icon={IconFileDescription}
          title="Contrato de locação"
          shortTitle="Contrato"
          onClick={() =>
            router.push(`/vendas/orcamentos/${quotationId}/contrato`)
          }
        />
      </PermissionGate>
      {canRenew && (
        <PermissionGate permissions={['sale:quotation:create']}>
          <CustomButton
            icon={IconRefresh}
            title="Renovar locação"
            shortTitle="Renovar"
            onClick={renew}
            isLoading={isLoading}
          />
        </PermissionGate>
      )}
    </>
  )
}
