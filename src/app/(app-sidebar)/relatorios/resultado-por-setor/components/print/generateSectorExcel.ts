'use client'

import * as XLSX from 'xlsx'
import { buildSignatureRows } from '@/lib/export-excel'
import type { ExportSignature } from '@/lib/export-signature'
import type { SectorReportPdfData } from '../../pdf-types'
import { formatCurrencyToBrl } from '@/lib/utils'
import { costUnknown, NO_COST, unknownCostNote } from '../../../unknown-cost'

export function generateSectorExcel(
  data: SectorReportPdfData,
  signature?: ExportSignature,
) {
  const rows: (string | number)[][] = []
  // A API manda o custo só com a base de custos e a permissão do resultado
  // da venda (01/01/2027): aí saem vendas, custo e resultado
  const withCost = data.generalCost !== undefined

  // Header row
  rows.push(
    withCost
      ? [
          'Setor',
          'Serviço',
          'Material',
          'Terceirizado',
          'Vendas',
          'Custo',
          'Resultado',
        ]
      : ['Setor', 'Vendas'],
  )

  // Sector rows
  data.sectors.forEach((sector) => {
    rows.push([
      sector.isActive === false ? `${sector.name} (inativo)` : sector.name,
      // A venda por natureza, antes do total
      ...(withCost
        ? [
            sector.work?.value ?? 0,
            sector.material?.value ?? 0,
            sector.outsourced?.value ?? 0,
          ]
        : []),
      sector.value,
      // Sem nenhum custo conhecido, `-` no lugar de R$ 0,00 (02/01/2027)
      ...(withCost
        ? costUnknown(sector.cost, sector.unknownCostValue)
          ? [NO_COST, NO_COST]
          : [sector.cost ?? 0, sector.result ?? 0]
        : []),
    ])
  })

  // Total row
  rows.push([
    'TOTAL GERAL',
    ...(withCost
      ? [
          data.generalWork?.value ?? 0,
          data.generalMaterial?.value ?? 0,
          data.generalOutsourced?.value ?? 0,
        ]
      : []),
    data.generalTotal,
    ...(withCost
      ? costUnknown(data.generalCost, data.generalUnknownCostValue)
        ? [NO_COST, NO_COST]
        : [data.generalCost ?? 0, data.generalResult ?? 0]
      : []),
  ])

  // Quanto das vendas está sem custo conhecido
  if (withCost && (data.generalUnknownCostValue ?? 0) > 0) {
    rows.push([unknownCostNote(data.generalUnknownCostValue ?? 0)])
  }

  // SEG-3: a identificação no rodapé, como nas planilhas das listas
  rows.push(...buildSignatureRows(signature))
  const ws = XLSX.utils.aoa_to_sheet(rows)

  // Set column widths
  ws['!cols'] = [
    { wch: 35 }, // Setor
    // Sem o custo: só as Vendas. Com ele: as três partes da venda, Vendas,
    // Custo e Resultado
    ...Array.from({ length: withCost ? 6 : 1 }, () => ({ wch: 22 })),
  ]

  // Format value columns as currency
  const range = XLSX.utils.decode_range(ws['!ref'] || 'A1')
  for (let r = 1; r <= range.e.r; r++) {
    for (let c = 1; c <= (withCost ? 6 : 1); c++) {
      const valueCell = ws[XLSX.utils.encode_cell({ r, c })]
      if (valueCell && typeof valueCell.v === 'number') {
        valueCell.t = 's'
        valueCell.v = formatCurrencyToBrl(valueCell.v as number)
      }
    }
  }

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Resultados por Setor')

  const now = new Date()
  const dd = String(now.getDate()).padStart(2, '0')
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  const yyyy = now.getFullYear()
  const hh = String(now.getHours()).padStart(2, '0')
  const min = String(now.getMinutes()).padStart(2, '0')
  const fileName = `resultado-por-setor-${dd}-${mm}-${yyyy}-${hh}h${min}.xlsx`

  XLSX.writeFile(wb, fileName)
}
