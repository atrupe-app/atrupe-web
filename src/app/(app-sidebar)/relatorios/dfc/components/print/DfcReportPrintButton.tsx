'use client'

import { useState } from 'react'
import { useExportSignature } from '@/hooks/useExportSignature'
import { useSearchParams } from 'next/navigation'
// EC-3: o @react-pdf/renderer não entra no topo do arquivo. Os componentes
// dele chegam como undefined na renderização do servidor e derrubam a página
// com "Element type is invalid". Biblioteca e documento são carregados dentro
// do clique que gera o PDF
import { toast } from 'sonner'

// UI
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

// Icons
import { IconDownload } from '@tabler/icons-react'

// Components

// Actions
import { getDfcReportPdfData } from '@/actions/dfc-report-pdf'

// Generators
import { generateDfcExcel } from './generateDfcExcel'

// Types
import type { DfcReportPdfData } from '../../pdf-types'

function getFilters(searchParams: URLSearchParams) {
  const startDate = searchParams.get('startDate') || undefined
  const endDate = searchParams.get('endDate') || undefined
  const regime =
    (searchParams.get('regime') as 'competencia' | 'realizado') || undefined

  return { startDate, endDate, regime }
}

export function DfcReportPrintButton() {
  // SEG-3: a identificação de quem gerou, no rodapé
  const getSignature = useExportSignature()
  const searchParams = useSearchParams()
  const [isLoading, setIsLoading] = useState(false)

  const handleGeneratePDF = async () => {
    try {
      setIsLoading(true)
      const filters = getFilters(searchParams)
      const data: DfcReportPdfData = await getDfcReportPdfData(filters)
      const [{ pdf }, { DfcReportPdf }] = await Promise.all([
        import('@react-pdf/renderer'),
        import('./DfcReportPdf'),
      ])

      const blob = await pdf(
        <DfcReportPdf data={data} exportSignature={getSignature()} />,
      ).toBlob()
      const url = URL.createObjectURL(blob)
      window.open(url, '_blank')
    } catch (error) {
      toast.error(`Erro ao gerar PDF: ${error}`)
    } finally {
      setIsLoading(false)
    }
  }

  const handleGenerateExcel = async () => {
    try {
      setIsLoading(true)
      const filters = getFilters(searchParams)
      const data: DfcReportPdfData = await getDfcReportPdfData(filters)
      generateDfcExcel(data, getSignature())
    } catch (error) {
      toast.error(`Erro ao gerar Excel: ${error}`)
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
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={handleGeneratePDF}>PDF</DropdownMenuItem>
        <DropdownMenuItem onClick={handleGenerateExcel}>Excel</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
