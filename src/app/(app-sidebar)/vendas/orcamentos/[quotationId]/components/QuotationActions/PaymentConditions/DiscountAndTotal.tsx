// React
import { useEffect } from 'react'

// Components
import { FormInput } from '@/components/common/form/FormInput'
import { FormBrlInput } from '@/components/common/form/FormBrlInput'
import { PickValuePercentSelect } from '@/components/common/PickValuePercentSelect'

import { useFormContext } from 'react-hook-form'

import type { QuotationPaymentConditionsType } from './schema'
import { calculatePercentCommission } from './utils'
import { splitCents } from '@/lib/paymentFee'

// Types
import type { QuotationType } from '@/types/sales/quotation'
import { discountOverBase } from '@/lib/discountLimit'
import { PermissionGate } from '@/components/common/PermissionGate'

interface Props {
  addComissionValue: number
  quotationData: QuotationType
  // EC-17: o pai precisa saber do estouro para bloquear o salvamento
  onDiscountLimitChange?: (exceeds: boolean) => void
}

export function DiscountAndTotal({
  addComissionValue,
  quotationData,
  onDiscountLimitChange,
}: Props) {
  const form = useFormContext<QuotationPaymentConditionsType>()

  const { watch, setValue } = form

  const baseValue = watch('paymentConditionsBaseValue') || 0
  const discountType = watch('discount.discountType')
  const discountTotal = watch('discount.discountTotal') || 0
  const installmentQty = watch('installmentQty')
  const installments = watch('installments') || []
  const hasDownPayment = watch('hasDownPayment')
  const downPaymentAmount = watch('downPayment.amount') || 0
  const commission = watch('commission')
  const mainAdditionalFee = watch('mainAdditionalFee') || 0
  const downPaymentAdditionalFee = watch('downPayment.additionalFee') || 0

  // Calcular o valor original sem nenhum desconto (soma dos totalValue dos produtos).
  // O limite mede o orçamento inteiro contra o preço base do cadastro
  // (ALT-8, a mesma conta da janela Valores): os itens abaixo da base mais o
  // desconto geral; o acréscimo e as linhas ficam fora (ALT-25, ORC-5)
  const { percentage: totalDiscountPercentage } = discountOverBase(
    quotationData?.quotationItems ?? [],
    discountTotal,
  )

  // Limite máximo de desconto do vendedor
  const maxDiscount = quotationData?.seller?.maxDiscount

  // Verificar se o desconto excede o limite
  const exceedsMaxDiscount =
    maxDiscount !== null &&
    maxDiscount !== undefined &&
    totalDiscountPercentage > maxDiscount

  // Valor máximo permitido para o Valor Total
  // = Valor base (já considera desc. dos itens) + Comissão(ADD) + Acréscimos
  const maxTotalValue =
    baseValue + addComissionValue + mainAdditionalFee + downPaymentAdditionalFee

  // Função para atualizar as parcelas quando o valor total mudar
  const updateInstallments = (newTotalValue: number) => {
    // Se não houver parcelas ou quantidade de parcelas, não faz nada
    if (!installments.length || !installmentQty) return

    // Valor a ser distribuído entre as parcelas (total - entrada)
    const valueToDistribute =
      newTotalValue - (hasDownPayment === 'true' ? downPaymentAmount : 0)

    // Cada parcela em centavos inteiros, a diferença na última (01/01/2027):
    // R$ 100,00 em 3 vezes dava 3 × R$ 33,333333
    const parts = splitCents(valueToDistribute, installments.length)

    // Atualizar o valor de cada parcela
    const updatedInstallments = installments.map((installment, index) => ({
      ...installment,
      amount: parts[index],
    }))

    setValue('installments', updatedInstallments, { shouldValidate: true })
  }

  // Função para recalcular a comissão quando o valor base ou desconto mudar
  const recalculateCommission = (newBaseValue: number) => {
    // Se não houver comissão ou não for do tipo percentual, não faz nada
    if (!commission || commission.commissionType !== 'PERCENT') return

    // Calcular o novo valor da comissão usando a função utilitária
    const newCommissionTotal = calculatePercentCommission(
      newBaseValue,
      commission.commissionValue,
      commission.type || undefined,
    )

    // Atualizar o valor total da comissão
    setValue('commission.totalCommission', newCommissionTotal)

    // Retornar o novo valor total da comissão para ser usado no cálculo do valor total
    return newCommissionTotal
  }

  // Calcula o valor total ao alterar o desconto
  const handleDiscountChange = (value: string | number | null) => {
    const inputDiscount = Number(value) || 0

    let discountTotal = 0
    let newTotalValue = 0

    if (discountType === 'VALUE') {
      // Para desconto em valor, o total do desconto é exatamente o valor inserido
      discountTotal = inputDiscount
      // Valor total = valor base - desconto
      newTotalValue = Math.max(baseValue - discountTotal, 0)
    } else if (discountType === 'PERCENT') {
      // Para desconto em percentual, calculamos o valor do desconto baseado no percentual
      const discountPercentage = inputDiscount / 100
      // Em centavos inteiros (01/01/2027): 7% de R$ 91,35 dava R$ 6,3945 de
      // desconto, e o total e as parcelas saíam com fração de centavo
      discountTotal = Math.round(baseValue * discountPercentage)
      // Valor total = valor base - valor calculado do desconto
      newTotalValue = Math.max(baseValue - discountTotal, 0)
    }
    // O orçamento gravado antes com fração nos itens: o total fica inteiro
    newTotalValue = Math.round(newTotalValue)

    // Recalcular a comissão se for do tipo percentual
    let newCommissionValue = 0
    if (
      commission?.type === 'ADD' &&
      commission?.commissionType === 'PERCENT'
    ) {
      // Valor base para comissão = valor base - desconto
      const commissionBaseValue = newTotalValue
      newCommissionValue = recalculateCommission(commissionBaseValue) || 0
    } else if (
      commission?.type === 'ADD' &&
      commission?.commissionType === 'VALUE'
    ) {
      // Para comissão em valor fixo, mantemos o valor atual
      newCommissionValue = commission.totalCommission || 0
    }

    // Adicionar valor da comissão ao total apenas se for do tipo ADD
    const finalTotalValue =
      newTotalValue + (commission?.type === 'ADD' ? newCommissionValue : 0)

    // Atualizar o valor total e o desconto total
    setValue('totalValue', finalTotalValue)
    setValue('discount.discountTotal', discountTotal)

    // Atualizar as parcelas com o novo valor total
    updateInstallments(finalTotalValue)
  }

  // Calcula o desconto ao alterar o valor total
  const handleTotalValueChange = (value: number | null) => {
    let totalValue = Number(value) || 0

    // Limitar ao valor máximo permitido
    if (totalValue > maxTotalValue) {
      totalValue = maxTotalValue
      setValue('totalValue', maxTotalValue)
    }

    // Não permitir valores negativos
    if (totalValue < 0) {
      totalValue = 0
      setValue('totalValue', 0)
    }

    // Remover a comissão do valor total para calcular o desconto corretamente
    const totalWithoutCommission = totalValue - addComissionValue

    let newDiscount = 0
    let discountTotal = 0

    if (discountType === 'VALUE') {
      // Para desconto em valor, calculamos diretamente a diferença, em
      // centavos inteiros
      newDiscount = Math.round(Math.max(baseValue - totalWithoutCommission, 0))
      discountTotal = newDiscount
    } else if (discountType === 'PERCENT') {
      // Para desconto percentual, calculamos a porcentagem em relação ao valor base
      if (baseValue > 0) {
        // Evitar divisão por zero
        newDiscount = Math.max(
          ((baseValue - totalWithoutCommission) / baseValue) * 100,
          0,
        )
        // O percentual guarda as casas dele; o valor do desconto é inteiro
        discountTotal = Math.round((newDiscount / 100) * baseValue)
      } else {
        newDiscount = 0
        discountTotal = 0
      }
    }

    // Recalcular a comissão se for do tipo percentual
    if (
      commission?.type === 'ADD' &&
      commission?.commissionType === 'PERCENT'
    ) {
      // Valor base para comissão = valor total sem comissão
      const commissionBaseValue = totalWithoutCommission
      recalculateCommission(commissionBaseValue)
    } else if (
      commission?.type === 'ADD' &&
      commission?.commissionType === 'VALUE'
    ) {
      // Para comissão em valor fixo, não precisamos fazer nada
      // A comissão já está incluída no addComissionValue
    }

    // Atualizar o valor do desconto e o desconto total
    setValue('discount.discountValue', Number(newDiscount.toFixed(4)))
    setValue('discount.discountTotal', discountTotal)

    // Atualizar as parcelas com o novo valor total
    updateInstallments(totalValue)
  }

  useEffect(() => {
    onDiscountLimitChange?.(Boolean(exceedsMaxDiscount))
  }, [exceedsMaxDiscount, onDiscountLimitChange])

  // Mensagem de erro do desconto
  const discountErrorMessage = exceedsMaxDiscount
    ? `Desconto total (${totalDiscountPercentage.toFixed(1)}%) excede o limite do vendedor (${maxDiscount}%)`
    : undefined

  return (
    <>
      <div className="flex-[1_0_200px]">
        {discountType === 'VALUE' ? (
          <FormBrlInput
            name="discount.discountValue"
            label="Desconto"
            className="[&>input]:-ml-1"
            additionalOnChange={handleDiscountChange}
            startAdornment={
              <PickValuePercentSelect
                name="discount.discountType"
                onChange={() => {
                  setValue('discount.discountValue', 0)
                  setValue('discount.discountTotal', 0)
                  handleDiscountChange(0)
                }}
              />
            }
          />
        ) : (
          <FormInput
            type="number"
            name="discount.discountValue"
            label="Desconto"
            additionalOnChange={handleDiscountChange}
            startAdornment={
              <PickValuePercentSelect
                name="discount.discountType"
                onChange={() => {
                  setValue('discount.discountValue', 0)
                  setValue('discount.discountTotal', 0)
                  handleDiscountChange(0)
                }}
              />
            }
          />
        )}
        {discountErrorMessage && (
          <p className="mt-1 text-xs text-error">{discountErrorMessage}</p>
        )}
      </div>

      <PermissionGate permissions={['values:values:edit']}>
        <FormBrlInput
          name="totalValue"
          label="Valor total"
          startAdornment={<>R$</>}
          width="flex-[1_0_200px]"
          additionalOnChange={handleTotalValueChange}
        />
      </PermissionGate>
    </>
  )
}
