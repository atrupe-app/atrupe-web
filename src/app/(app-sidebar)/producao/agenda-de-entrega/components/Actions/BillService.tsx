'use client'

// Icon Imports
import { useQuotationCredit } from '@/hooks/queries/useQuotationCredit'
import { IconCircleCheck, IconAlertTriangle } from '@tabler/icons-react'

// UI component Imports
import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogTitle,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogContent,
  AlertDialogDescription,
} from '@/components/ui/alert-dialog'
import { FeaturedIcon } from '@/components/ui/featured-icon'

// Third-party
import { useQueryClient } from '@tanstack/react-query'

// Type
import type { SearchParamsType } from '@/types/coreTypes'
import type { DeliveryScheduleType } from '@/types/production/deliverySchedule'

// Action
import { createItemNew } from '@/actions/_cruds'

interface Props extends SearchParamsType {
  open: boolean
  setOpen: (value: string) => void
  rowData?: DeliveryScheduleType
  // Faturado: o id do título gerado, para a tela abrir as parcelas em
  // seguida (forma de pagamento e vencimentos). Nulo na série sem lançamento
  onBilled?: (receivableId: string | null) => void
}
export function BillServiceDialog({ open, rowData, setOpen, onBilled }: Props) {
  const queryClient = useQueryClient()
  const quotationId = rowData?.order?.quotation?.id
  // Cliente bloqueado no limite de crédito não gera cobrança (24/10/2026)
  const { data: credit } = useQuotationCredit(
    quotationId,
    open && !!quotationId,
    'bill',
  )
  const blocked = !!credit?.applies && !!credit?.blockClient

  const handleBill = async () => {
    if (blocked) {
      toast.error('Este cliente está bloqueado no cadastro: não gera cobrança')
      return
    }

    const res = await createItemNew({
      route: `/sale/quotation/${quotationId}/bill`,
    })

    if (!res.success) {
      toast.error(res.message)
      return
    }

    toast.success('Serviço faturado')

    queryClient.invalidateQueries({ queryKey: ['delivery-schedule-list'] })
    queryClient.invalidateQueries({ queryKey: ['delivery-schedule-totals'] })

    const receivable = (res.data as { receivable?: { id?: string } | null })
      ?.receivable
    onBilled?.(receivable?.id ?? null)
  }

  const handleOpenChange = (openDialog: boolean) => {
    setOpen(openDialog ? 'billing' : '')
  }

  return (
    <>
      <AlertDialog open={open} onOpenChange={handleOpenChange}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <FeaturedIcon
              Icon={IconAlertTriangle}
              size="lg"
              tone="warning"
              className="mx-auto mb-2 flex"
            />
            <AlertDialogTitle>
              Realizar faturamento deste serviço?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {blocked
                ? 'Este cliente está bloqueado no cadastro: o serviço não pode ser faturado até o desbloqueio, na aba Limite de crédito do cliente.'
                : 'As parcelas entram no Fluxo financeiro com a forma de pagamento do orçamento e os vencimentos contados a partir de hoje. Na tela seguinte você confere e ajusta a forma de pagamento, as datas e as parcelas.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBill}
              RightIcon={IconCircleCheck}
              disabled={blocked}
            >
              Faturar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
