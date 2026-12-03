'use client'

import { useState } from 'react'
import { useExportSignature } from '@/hooks/useExportSignature'
// EC-3: o @react-pdf/renderer não entra no topo do arquivo. Os componentes
// dele chegam como undefined na renderização do servidor e derrubam a página
// com "Element type is invalid". Biblioteca e documento são carregados dentro
// do clique que gera o PDF
import { toast } from 'sonner'
import { useSearchParams } from 'next/navigation'
import { useSession } from 'next-auth/react'

// Hooks
import { usePermissions } from '@/hooks/usePermissions'

// UI
import {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'

// Icon
import { IconDownload } from '@tabler/icons-react'

// Actions
import { getCommissionPdfData } from '@/actions/commission-report-pdf'

// Mode
import { commissionFilters, commissionModeOf } from '../../mode'

// PDF Component

// Excel
import { generateCommissionExcel } from './generateCommissionExcel'

export function CommissionReportPrintButton() {
  // SEG-3: a identificação de quem gerou, no rodapé
  const getSignature = useExportSignature()
  const [isLoading, setIsLoading] = useState(false)
  const searchParams = useSearchParams()

  // EC-25, como na tabela: sem a permissão de ver vendas de outros
  // vendedores, a impressão vai presa ao vendedor da sessão (CR-3)
  const { data: session } = useSession()
  const { hasAnyPermission } = usePermissions()
  const canSeeOtherSellers = hasAnyPermission([
    'sale:other_quotation:view',
    'sale:other_sellers:view',
  ])
  const restrictedSellerId = canSeeOtherSellers
    ? undefined
    : session?.user?.employeeId

  // As mesmas datas e o mesmo modo da tela, inclusive o vendedor filtrado:
  // antes a impressão saía com todos os vendedores
  const getFilters = () =>
    commissionFilters(
      {
        commissionType: searchParams.get('commissionType'),
        period: searchParams.get('period'),
        startDate: searchParams.get('startDate'),
        endDate: searchParams.get('endDate'),
        receivedStartDate: searchParams.get('receivedStartDate'),
        receivedEndDate: searchParams.get('receivedEndDate'),
        sellerId: searchParams.get('sellerId'),
      },
      restrictedSellerId,
    )

  const mode = commissionModeOf(searchParams.get('commissionType'))

  const handleGeneratePDF = async () => {
    setIsLoading(true)
    try {
      const pdfData = await getCommissionPdfData(getFilters())

      if (!pdfData) {
        throw new Error('Erro ao buscar dados do PDF')
      }

      const [{ pdf }, { CommissionReportPdf }] = await Promise.all([
        import('@react-pdf/renderer'),

        import('./CommissionReportPdf'),
      ])

      const blob = await pdf(
        <CommissionReportPdf
          data={pdfData}
          mode={mode}
          exportSignature={getSignature()}
        />,
      ).toBlob()
      const url = URL.createObjectURL(blob)
      window.open(url, '_blank')
    } catch (error) {
      console.error('Erro ao gerar PDF:', error)
      toast.error('Não deu para gerar o PDF. Tente de novo.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleGenerateExcel = async () => {
    setIsLoading(true)
    try {
      const data = await getCommissionPdfData(getFilters())

      if (!data) {
        throw new Error('Não deu para carregar. Tente de novo.')
      }

      generateCommissionExcel(data, mode, getSignature())
    } catch (error) {
      console.error('Erro ao gerar Excel:', error)
      toast.error('Não deu para gerar o Excel. Tente de novo.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          size="md"
          variant="neutralOutline"
          isLoading={isLoading}
          LeftIcon={IconDownload}
        >
          Exportar
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="min-w-28" align="end">
        <DropdownMenuItem onClick={handleGeneratePDF} disabled={isLoading}>
          PDF
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleGenerateExcel} disabled={isLoading}>
          Excel
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
