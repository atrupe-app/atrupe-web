// Components
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { FormSelect } from '@/components/common/form/FormSelect'
import { billingOptions } from '@/app/(app-sidebar)/configuracoes/vendas/series-de-venda/components/EditItem'

import { QuotationPaymentConditionsType } from './schema'
import type { QuotationType } from '@/types/sales/quotation'
import { InfoHint } from '@/components/common/InfoHint'

const typeOptions = [
  { value: 'NFE', label: 'NF-e' },
  { value: 'NFSE', label: 'NFS-e' },
  { value: 'OTHER', label: 'A definir' },
]

interface Props {
  quotationData: QuotationType
}

export function TypeAndBilling({ quotationData }: Props) {
  const { canBillOnDeliveryAndCheckout } = usePlanFeatures()

  // O faturamento é da série. Só na série em que o vendedor define (LITE em
  // diante; Maicol, 01/12/2026) ele escolhe aqui, entre faturar no pedido e
  // faturar na entrega. Nas outras, o campo mostra o da série, travado
  const currentBillingValue =
    quotationData.paymentConditions?.billing || 'ON_ORDER'
  const sellerDefines =
    quotationData.serie?.billing === 'SELLER_CHOICE' &&
    canBillOnDeliveryAndCheckout()
  const filteredBillingOptions = billingOptions.filter((option) =>
    sellerDefines
      ? option.value === 'ON_ORDER' || option.value === 'ON_DELIVERY'
      : option.value === currentBillingValue,
  )

  return (
    <>
      <FormSelect<QuotationPaymentConditionsType>
        name="type"
        labelSuffix={
          <InfoHint title="Nota">
            <p>
              Escolha a nota fiscal desta venda: de produto (NF-e) ou de serviço
              (NFS-e).
            </p>
            <p>
              Se ainda não sabe, deixe &quot;A definir&quot; e escolha na hora
              de faturar.
            </p>
          </InfoHint>
        }
        label="Nota"
        options={typeOptions}
        width="flex-[1_0_100px]"
      />

      <FormSelect<QuotationPaymentConditionsType>
        name="billing"
        labelSuffix={
          <InfoHint title="Faturamento">
            <p>
              Escolha quando a cobrança é gerada: na aprovação do pedido ou só
              na entrega.
            </p>
            <p>Quando o campo vem travado, quem define é a série da venda.</p>
          </InfoHint>
        }
        label="Faturamento"
        options={filteredBillingOptions}
        width="flex-[1_0_200px]"
        disabled={!sellerDefines}
      />
    </>
  )
}
