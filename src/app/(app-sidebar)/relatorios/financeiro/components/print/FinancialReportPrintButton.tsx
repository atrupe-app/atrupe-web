'use client'

import { useState } from 'react'
import { useExportSignature } from '@/hooks/useExportSignature'
// EC-3: o @react-pdf/renderer não entra no topo do arquivo. Os componentes
// dele chegam como undefined na renderização do servidor e derrubam a página
// com "Element type is invalid". Biblioteca e documento são carregados dentro
// do clique que gera o PDF
import { toast } from 'sonner'
import { useSearchParams } from 'next/navigation'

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
import { getFinancialPdfData } from '@/actions/financial-report-pdf'

import {
  calculatePeriodDates,
  formatDateToISO,
  type PeriodType,
} from '@/lib/filter-utils'

// PDF Component

// Excel
import { generateFinancialExcel } from './generateFinancialExcel'

export function FinancialReportPrintButton() {
  // SEG-3: a identificação de quem gerou, no rodapé
  const getSignature = useExportSignature()
  const [isLoading, setIsLoading] = useState(false)
  const searchParams = useSearchParams()

  const getFilters = () => {
    let startDate = searchParams.get('startDate') || undefined
    let endDate = searchParams.get('endDate') || undefined

    if (!startDate || !endDate) {
      const period = (searchParams.get('period') || 'thisMonth') as PeriodType
      const dates = calculatePeriodDates(period)
      if (dates) {
        startDate = formatDateToISO(dates.startDate)
        endDate = formatDateToISO(dates.endDate)
      }
    }

    return {
      tab: searchParams.get('tab') || 'receitas',
      status: searchParams.get('status') || 'received',
      clientId: searchParams.get('clientId') || undefined,
      startDate,
      endDate,
    }
  }

  const handleGeneratePDF = async () => {
    setIsLoading(true)
    try {
      const pdfData = await getFinancialPdfData(getFilters())

      if (!pdfData) {
        throw new Error('Erro ao buscar dados do PDF')
      }

      const [{ pdf }, { FinancialReportPdf }] = await Promise.all([
        import('@react-pdf/renderer'),

        import('./FinancialReportPdf'),
      ])

      const blob = await pdf(
        <FinancialReportPdf data={pdfData} exportSignature={getSignature()} />,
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
      const data = await getFinancialPdfData(getFilters())

      if (!data) {
        throw new Error('Não deu para carregar. Tente de novo.')
      }

      generateFinancialExcel(data, getSignature())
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
