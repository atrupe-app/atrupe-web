'use client'

// O orçamento cuja série fatura na frente de caixa (VR-5, revista em
// 26/10/2026), venda rápida ou comum. É o mesmo orçamento (VR-3), com duas
// diferenças: no lugar das condições de pagamento entra o recebimento (FC-1),
// e depois de enviada ou cobrada a venda trava (FC-11) e a tela passa a
// mostrar onde ela está.

// Next
import Link from 'next/link'

// UI
import { Button } from '@/components/ui/button'

// Components
import { QuotationSummary } from './Summary'
import { QuotationDelivery } from './Delivery'
import { QuotationItems } from './QuotationItems'
import { QuotationActions } from './QuotationActions'
import { QuotationTopbar } from './QuotationTopbar'
import { PermissionGate } from '@/components/common/PermissionGate'
import {
  useQuickSale,
  QuickSaleStatusCard,
  QuickSaleCheckoutCard,
  QuickSaleCheckoutButton,
} from './QuickSaleCheckout'
import { useDiscardEmptyQuickSale } from './useDiscardEmptyQuickSale'

// Contexts
import { QuotationProvider } from '@/contexts/quotationContext'

// Types
import { QuotationType } from '@/types/sales/quotation'

// Icons
import { IconExternalLink } from '@tabler/icons-react'
import { Icon } from '@/components/ui/icon'

interface Props {
  data: QuotationType
  previousUrl: string
}

export function QuickSaleQuotation({ data, previousUrl }: Props) {
  const sale = useQuickSale(data)
  const { checkout } = sale
  // Sair sem lançar nenhum item não deixa registro vazio na lista
  useDiscardEmptyQuickSale(data)

  // Enviar é aprovar (FC-12): para a tela, a venda que saiu é uma venda
  // aprovada, e os itens ficam só para leitura, pelas mesmas regras que já
  // valem para o orçamento aprovado
  const locked = !!checkout || data.status === 'APPROVED'
  const view = locked ? { ...data, status: 'APPROVED' } : data

  const topbar = (
    <QuotationTopbar
      data={data}
      previousUrl={previousUrl}
      status={view.status}
      withResult={!locked}
      primaryCta={
        data?.orderId ? (
          <Button type="button" variant="neutralOutline" asChild>
            <Link href={`/vendas/ordens-de-servico/${data.orderId}`}>
              Ver ordem de serviço
              <Icon icon={IconExternalLink} size="md" className="ml-2" />
            </Link>
          </Button>
        ) : undefined
      }
    />
  )

  if (locked) {
    return (
      <PermissionGate permissions={['sale:quotation:view']}>
        <div className="sale-compact space-y-5">
          {topbar}
          <div className="space-y-3">
            {checkout && (
              <QuickSaleStatusCard sale={sale} checkout={checkout} />
            )}
            <QuotationSummary data={view} />
            <QuotationProvider>
              <QuotationItems data={view} />
            </QuotationProvider>
            <QuotationDelivery quotationData={view} />
          </div>
        </div>
      </PermissionGate>
    )
  }

  return (
    <PermissionGate permissions={['sale:quotation:view']}>
      <div className="sale-compact space-y-5">
        {topbar}
        <div className="space-y-3">
          <QuotationActions
            data={data}
            primaryAction={<QuickSaleCheckoutButton sale={sale} />}
            hidePrint={
              !data?.client?.id || data.client.id === sale.defaultClientId
            }
          />
          <QuotationSummary data={data} />
          <QuotationProvider>
            <QuotationItems data={data} />
          </QuotationProvider>
          <QuotationDelivery quotationData={data} />
          {/* O fechamento da venda fica depois dos itens, como o total de um
              carrinho: é o último gesto do vendedor */}
          <QuickSaleCheckoutCard sale={sale} />
        </div>
      </div>
    </PermissionGate>
  )
}
