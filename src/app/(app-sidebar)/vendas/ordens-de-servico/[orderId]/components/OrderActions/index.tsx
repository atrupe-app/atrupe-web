'use client'

// React
import { useState } from 'react'

// Components
import { toast } from 'sonner'
// EC-3: o @react-pdf/renderer não entra no topo do arquivo. Os componentes
// dele chegam como undefined na renderização do servidor e derrubam a página
// com "Element type is invalid". Biblioteca e documento são carregados dentro
// do clique que gera o PDF
import { useIconOnlyWhenWrapping } from '@/hooks/useIconOnlyWhenWrapping'
import { CancelOrder } from './CancelOrder'
import { EmitNfe } from './EmitNfe'
import { RedoOrder } from './RedoOrder'
import { RentalActions } from './RentalActions'
import { CutPlanButton } from './CutPlanButton'
import { CustomButton } from '@/components/common/CustomButton'
import { PermissionGate } from '@/components/common/PermissionGate'
import { buildPdfFileName } from '@/components/common/PrintQuotation/buildPdfFileName'
// Icons
import { IconPrinter } from '@tabler/icons-react'

// Types
import { OrderType } from '@/types/sales/order'
import { PrintQuotationDialog } from '@/components/common/PrintQuotation/PrintQuotationDialog'

import { getItem } from '@/actions/_cruds'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { FEATURES } from '@/consts/features'
import { documentCompanyId } from '@/lib/theme/document'

interface Props {
  data: OrderType
}

export function OrderActions({ data }: Props) {
  const [openPrint, setOpenPrint] = useState(false)
  const [type, setType] = useState<'production' | 'order'>('order')
  const [isLoadingPDF, setIsLoadingPDF] = useState(false)

  const status = {
    notCanceled: data?.status !== 'CANCELED',
  }

  const handleGeneratePDF = async () => {
    const formData = {
      showImages: true,
      showDimensions: true,
      showUnitValue: true,
      showFinalValue: true,
      showTotalValue: true,
      showPaymentDelivery: true,
      showItemsDetails: true,
    }

    setIsLoadingPDF(true)
    try {
      // Buscar dados do PDF da API
      const result = await getItem({
        route: `sale/quotation/${data?.quotation?.id}/pdf-data`,
      })

      if (!result.success) {
        throw new Error(result.message)
      }

      const pdfData = result.data

      const [{ pdf }, { GeneratePdf }] = await Promise.all([
        import('@react-pdf/renderer'),

        import('@/components/common/PrintQuotation/GeneratePdf'),
      ])

      const blob = await pdf(
        <GeneratePdf
          data={pdfData}
          type="production"
          printOptions={formData}
        />,
      ).toBlob()

      const fileName = buildPdfFileName(pdfData, 'production')

      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = fileName
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (error) {
      toast.error('Não deu para gerar o PDF. Tente de novo.')
      console.error('Erro ao gerar PDF:', error)
    } finally {
      setIsLoadingPDF(false)
    }
  }

  const canCancel = status.notCanceled

  const { hasFeature } = usePlanFeatures()
  // Sem caber numa linha, a fileira mostra só os ícones (29/12/2026)
  const actionsRow = useIconOnlyWhenWrapping<HTMLDivElement>()
  const hasFiscalModule = hasFeature('nota_fiscal')

  return (
    <>
      <div
        ref={actionsRow.ref}
        data-icon-only={actionsRow.iconOnly || undefined}
        className="flex flex-wrap justify-between gap-4"
      >
        <div className="flex flex-wrap gap-4">
          <PermissionGate permissions={['sale:order:view']}>
            <CustomButton
              icon={IconPrinter}
              title="Via de produção"
              onClick={handleGeneratePDF}
              isLoading={isLoadingPDF}
            />
            <CustomButton
              icon={IconPrinter}
              title="Via do cliente"
              onClick={() => {
                setOpenPrint(true)
                setType('order')
              }}
            />
          </PermissionGate>
          {/* O plano de corte dos itens montados pela composição (CP-20) */}
          <CutPlanButton quotationId={data?.quotation?.id} />
          {/* O contrato e o Renovar da locação (área 14) */}
          {hasFeature(FEATURES.PRODUCTS.RENTAL) && (
            <RentalActions data={data} />
          )}
          {hasFiscalModule && (
            <PermissionGate permissions={['nota_fiscal:emitir:create']}>
              <EmitNfe data={data} />
            </PermissionGate>
          )}
        </div>
        <div className="flex flex-wrap gap-4">
          {/* "Reprocessar aprovação" saiu do topo (Maicol, 29/12/2026): é
              conserto raro e ocupava lugar de ação do dia a dia. A rota
              continua no servidor; o aviso na própria ordem, com a tentativa
              automática, vem em seguida (ReprocessApproval.tsx fica para
              ele) */}
          {/* Refazer a O.S. (GP-51): cancela e cria a nova ligada */}
          {data?.id ? (
            <RedoOrder
              orderId={data.id}
              canRedo={canCancel && data?.status !== 'FINISHED'}
            />
          ) : null}
          {canCancel ? (
            <PermissionGate permissions={['sale:order:edit']}>
              <CancelOrder data={data} />
            </PermissionGate>
          ) : null}
        </div>
      </div>

      <PrintQuotationDialog
        type={type}
        quotationId={data?.quotation?.id}
        companyId={documentCompanyId(data?.quotation)}
        open={openPrint}
        onOpenChange={setOpenPrint}
      />
    </>
  )
}
