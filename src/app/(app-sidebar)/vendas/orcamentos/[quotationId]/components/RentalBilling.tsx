'use client'

// A cobrança mensal da locação longa no orçamento (LC-12; área 14, LITE). A
// locação de mais de 30 dias marcada para cobrar todo mês vai em uma parcela
// a cada 30 dias, com vencimento no início de cada trecho; os outros itens
// do orçamento vão na entrada. O botão grava isso na condição de pagamento
// do orçamento, na forma de pagamento já escolhida; a aprovação gera as
// contas a receber como em toda venda. O vendedor ainda pode ajustar em
// Condições de pagamento.

import { useState } from 'react'
import { toast } from 'sonner'
import { useQuery, useQueryClient } from '@tanstack/react-query'

import { Button } from '@/components/ui/button'
import { PermissionGate } from '@/components/common/PermissionGate'
import { formatCurrencyToBrl } from '@/lib/utils'
import { applyRentalPlan, getRentalPlan } from '@/actions/rental'
import type { QuotationType } from '@/types/sales/quotation'

const formatDay = (value: string) => {
  const [year, month, day] = value.slice(0, 10).split('-')
  return `${day}/${month}/${year}`
}

export function RentalBilling({
  quotationData,
  queryKey,
}: {
  quotationData: QuotationType
  // A consulta do orçamento, para a tela ler as parcelas gravadas
  queryKey: string
}) {
  const queryClient = useQueryClient()
  const [saving, setSaving] = useState(false)
  // O plano muda com os itens: o valor, o início e o período
  const signature = quotationData.quotationItems
    .map(
      (item) =>
        `${item.id}:${item.finalValue}:${item.rental?.start ?? ''}:${item.rental?.days ?? ''}:${item.rental?.monthly ? 1 : 0}`,
    )
    .join('|')
  const { data: res } = useQuery({
    queryKey: ['rental-plan', quotationData.id, signature],
    queryFn: () => getRentalPlan(quotationData.id),
  })
  const plan = res?.data
  if (!plan) return null

  const closed = ['APPROVED', 'PENDING_PAYMENT'].includes(quotationData.status)

  const apply = async () => {
    setSaving(true)
    const result = await applyRentalPlan(quotationData.id)
    setSaving(false)
    if (!result.success) {
      toast.error(result.message)
      return
    }
    toast.success('Parcelas da locação gravadas nas condições de pagamento')
    queryClient.invalidateQueries({ queryKey: [queryKey] })
  }

  return (
    <div className="space-y-3 rounded-lg border border-gray-200 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-gray-800">
            Cobrança mensal da locação
          </p>
          <p className="text-sm text-gray">
            Uma parcela a cada 30 dias de locação, com vencimento no início de
            cada trecho. Os outros itens do orçamento vão na entrada.
          </p>
        </div>
        {!closed && (
          <PermissionGate permissions={['sale:quotation:edit']}>
            <Button
              type="button"
              size="sm"
              variant="neutralOutline"
              onClick={apply}
              isLoading={saving}
              disabled={saving}
            >
              Usar estas parcelas
            </Button>
          </PermissionGate>
        )}
      </div>
      <PermissionGate permissions={['values:values:view']}>
        <ul className="space-y-0.5 text-sm text-gray-700">
          {plan.downPayment > 0 && (
            <li>
              Entrada (demais itens):{' '}
              <span className="font-medium">
                {formatCurrencyToBrl(plan.downPayment)}
              </span>
            </li>
          )}
          {plan.installments.map((installment) => (
            <li key={`${installment.itemId}-${installment.number}`}>
              {installment.name}, parcela {installment.number} de{' '}
              {installment.of}: {formatDay(installment.from)} a{' '}
              {formatDay(installment.to)}, vence em{' '}
              {formatDay(installment.dueDate)}:{' '}
              <span className="font-medium">
                {formatCurrencyToBrl(installment.amount)}
              </span>
            </li>
          ))}
        </ul>
      </PermissionGate>
      {!closed && (
        <p className="text-xs text-gray">
          O botão grava a entrada e as parcelas na forma de pagamento do
          orçamento. Se os itens mudarem depois, use o botão de novo.
        </p>
      )}
    </div>
  )
}
