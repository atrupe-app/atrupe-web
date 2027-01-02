'use client'

import * as XLSX from 'xlsx'
import { buildSignatureRows } from '@/lib/export-excel'
import type { ExportSignature } from '@/lib/export-signature'
import type { ProductsReportPdfData } from '../../pdf-types'
import { formatCurrencyToBrl } from '@/lib/utils'
import { formatUnit } from '../../utils'
import { costUnknown, NO_COST, unknownCostNote } from '../../../unknown-cost'

// Coluna de valor (índice base 0), formatada como texto no fim
const VALUE_COL = 3

export function generateProductsExcel(
  data: ProductsReportPdfData,
  signature?: ExportSignature,
) {
  const rows: (string | number)[][] = []

  // A API manda o custo só com a base de custos e a permissão do resultado
  // da venda (01/01/2027): aí saem também o custo e o resultado
  const withCost = data.totalCost !== undefined

  rows.push([`Período: ${data.period.start} a ${data.period.end}`, '', '', ''])
  rows.push([
    'Produto',
    'Qtd. vendida',
    'Un. comercial',
    'Valor total',
    ...(withCost ? ['Custo', 'Resultado'] : []),
  ])

  data.products.forEach((product) => {
    // Quantidade fica numérica para somar e filtrar na planilha
    rows.push([
      product.name,
      product.quantity,
      formatUnit(product.unit),
      product.value,
      // Sem nenhum custo conhecido, `-` no lugar de R$ 0,00 (02/01/2027)
      ...(withCost
        ? costUnknown(product.cost, product.unknownCostValue)
          ? [NO_COST, NO_COST]
          : [product.cost ?? 0, product.result ?? 0]
        : []),
    ])
  })

  rows.push([
    'TOTAL DOS PRODUTOS NO PERÍODO',
    '',
    '',
    data.totalValue,
    ...(withCost
      ? costUnknown(data.totalCost, data.totalUnknownCostValue)
        ? [NO_COST, NO_COST]
        : [data.totalCost ?? 0, data.totalResult ?? 0]
      : []),
  ])

  // Quanto das vendas está sem custo conhecido
  if (withCost && (data.totalUnknownCostValue ?? 0) > 0) {
    rows.push([unknownCostNote(data.totalUnknownCostValue ?? 0)])
  }

  // SEG-3: a identificação no rodapé, como nas planilhas das listas
  rows.push(...buildSignatureRows(signature))
  const ws = XLSX.utils.aoa_to_sheet(rows)

  ws['!cols'] = [
    { wch: 40 }, // Produto
    { wch: 14 }, // Qtd. vendida
    { wch: 14 }, // Un. comercial
    { wch: 18 }, // Valor total
    ...(withCost ? [{ wch: 18 }, { wch: 18 }] : []), // Custo e Resultado
  ]

  // Format value columns as currency
  const range = XLSX.utils.decode_range(ws['!ref'] || 'A1')
  for (let r = 1; r <= range.e.r; r++) {
    for (let c = VALUE_COL; c <= VALUE_COL + (withCost ? 2 : 0); c++) {
      const valueCell = ws[XLSX.utils.encode_cell({ r, c })]
      if (valueCell && typeof valueCell.v === 'number') {
        valueCell.t = 's'
        valueCell.v = formatCurrencyToBrl(valueCell.v as number)
      }
    }
  }

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Produtos vendidos')

  const now = new Date()
  const dd = String(now.getDate()).padStart(2, '0')
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  const yyyy = now.getFullYear()
  const hh = String(now.getHours()).padStart(2, '0')
  const min = String(now.getMinutes()).padStart(2, '0')
  const fileName = `relatorio-produtos-${dd}-${mm}-${yyyy}-${hh}h${min}.xlsx`

  XLSX.writeFile(wb, fileName)
}
