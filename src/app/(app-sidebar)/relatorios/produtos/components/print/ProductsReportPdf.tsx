'use client'

import { Page, Text, View, Document, StyleSheet } from '@react-pdf/renderer'

// Components
import { PdfHeader } from '@/components/common/PdfHeader'
import { PdfFooter } from '@/components/common/PdfFooter'
import type { ExportSignature } from '@/lib/export-signature'

// Types
import type { ProductsReportPdfData } from '../../pdf-types'
import type { ProductSold } from '../../types'

// Utils
import { formatCurrencyToBrl } from '@/lib/utils'
import { formatQuantity, formatUnit } from '../../utils'
import { costFigure, costUnknown } from '../../../unknown-cost'

const styles = StyleSheet.create({
  page: {
    width: '100vw',
    display: 'flex',
    flexDirection: 'column',
    fontFamily: 'Helvetica',
    fontSize: 9,
    paddingBottom: 30,
    paddingTop: 30,
    backgroundColor: '#fff',
  },
  container: {
    padding: 30,
    paddingTop: 0,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 15,
  },
  title: {
    fontSize: 10,
    color: '#667085',
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#1D2939',
  },
  period: {
    fontSize: 9,
    color: '#667085',
  },
  // Table Header
  tableHeader: {
    flexDirection: 'row',
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: '#344054',
    borderBottomWidth: 1,
    borderBottomColor: '#D0D5DD',
  },
  tableHeaderCell: {
    fontSize: 7,
    fontWeight: 'bold',
    color: '#667085',
    textTransform: 'uppercase',
  },
  colProduct: { width: '46%', paddingRight: 4 },
  colQuantity: { width: '18%', textAlign: 'right', paddingRight: 8 },
  colUnit: { width: '16%' },
  colValue: { width: '20%', textAlign: 'right' },
  // Com o custo (01/01/2027), seis colunas: produto, quantidade, unidade,
  // valor, custo e resultado
  colProductNarrow: { width: '30%', paddingRight: 4 },
  colQuantityNarrow: { width: '13%', textAlign: 'right', paddingRight: 8 },
  colUnitNarrow: { width: '12%' },
  colFigure: { width: '15%', textAlign: 'right' },
  // Table Row
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: '#EAECF0',
  },
  cellText: {
    fontSize: 9,
    color: '#1D2939',
  },
  cellMuted: {
    fontSize: 9,
    color: '#667085',
  },
  // Total row
  totalRow: {
    flexDirection: 'row',
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: '#344054',
    marginTop: 2,
  },
  totalText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#1D2939',
  },
  // O aviso da venda sem custo conhecido (02/01/2027)
  note: {
    fontSize: 8,
    color: '#667085',
    marginTop: 10,
  },
  // Page Number
  pageNumber: {
    position: 'absolute',
    bottom: 16,
    left: 0,
    right: 0,
    fontSize: 8,
    textAlign: 'center',
    color: '#667085',
  },
})

// O aviso da venda sem custo conhecido (02/01/2027): a mesma frase da tela
const UnknownCostNote = ({ value }: { value: number }) => (
  <Text style={styles.note}>
    {formatCurrencyToBrl(value)} das vendas do período estão sem custo conhecido
    e entram no resultado como se não tivessem custo.
  </Text>
)

interface Props {
  /** A identificação de quem gerou, no rodapé (SEG-3) */
  exportSignature?: ExportSignature
  data: ProductsReportPdfData
}

export function ProductsReportPdf({ data, exportSignature }: Props) {
  // A API manda o custo só com a base de custos e a permissão do resultado
  const withCost = data.totalCost !== undefined
  const col = withCost
    ? {
        product: styles.colProductNarrow,
        quantity: styles.colQuantityNarrow,
        unit: styles.colUnitNarrow,
        value: styles.colFigure,
      }
    : {
        product: styles.colProduct,
        quantity: styles.colQuantity,
        unit: styles.colUnit,
        value: styles.colValue,
      }

  // Sem nenhum custo conhecido, o custo e o resultado saem com `-`
  const totalNoCost = costUnknown(data.totalCost, data.totalUnknownCostValue)

  const renderProduct = (product: ProductSold) => (
    <View
      key={`${product.productId ?? product.name}-${product.unit}`}
      style={styles.tableRow}
      wrap={false}
    >
      <View style={col.product}>
        <Text style={styles.cellText}>{product.name}</Text>
      </View>
      <View style={col.quantity}>
        <Text style={styles.cellText}>{formatQuantity(product.quantity)}</Text>
      </View>
      <View style={col.unit}>
        <Text style={styles.cellMuted}>{formatUnit(product.unit)}</Text>
      </View>
      <View style={col.value}>
        <Text style={styles.cellText}>
          {formatCurrencyToBrl(product.value)}
        </Text>
      </View>
      {withCost && (
        <>
          <View style={styles.colFigure}>
            <Text style={styles.cellText}>
              {costFigure(
                product.cost,
                costUnknown(product.cost, product.unknownCostValue),
              )}
            </Text>
          </View>
          <View style={styles.colFigure}>
            <Text style={styles.cellText}>
              {costFigure(
                product.result,
                costUnknown(product.cost, product.unknownCostValue),
              )}
            </Text>
          </View>
        </>
      )}
    </View>
  )

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* O cabeçalho encosta no topo: o marginTop negativo cancela a folga
            da página, como no PDF do orçamento */}
        <View style={{ marginTop: -30 }}>
          <PdfHeader company={data.company} />
        </View>

        <View style={styles.container}>
          {/* Title */}
          <View style={styles.titleRow}>
            <View>
              <Text style={styles.title}>Relatório</Text>
              <Text style={styles.subtitle}>Produtos vendidos</Text>
            </View>
            <Text style={styles.period}>
              Período: {data.period.start} a {data.period.end}
            </Text>
          </View>

          {/* Table Header */}
          <View style={styles.tableHeader} fixed>
            <View style={col.product}>
              <Text style={styles.tableHeaderCell}>Produto</Text>
            </View>
            <View style={col.quantity}>
              <Text style={styles.tableHeaderCell}>Qtd. vendida</Text>
            </View>
            <View style={col.unit}>
              <Text style={styles.tableHeaderCell}>Un. comercial</Text>
            </View>
            <View style={col.value}>
              <Text style={styles.tableHeaderCell}>Valor total</Text>
            </View>
            {withCost && (
              <>
                <View style={styles.colFigure}>
                  <Text style={styles.tableHeaderCell}>Custo</Text>
                </View>
                <View style={styles.colFigure}>
                  <Text style={styles.tableHeaderCell}>Resultado</Text>
                </View>
              </>
            )}
          </View>

          {/* Products */}
          {data.products.map(renderProduct)}

          {/* Total */}
          <View style={styles.totalRow} wrap={false}>
            <View style={col.product}>
              <Text style={styles.totalText}>
                Total dos produtos no período
              </Text>
            </View>
            <View style={col.quantity} />
            <View style={col.unit} />
            <View style={col.value}>
              <Text style={styles.totalText}>
                {formatCurrencyToBrl(data.totalValue)}
              </Text>
            </View>
            {withCost && (
              <>
                <View style={styles.colFigure}>
                  <Text style={styles.totalText}>
                    {costFigure(data.totalCost, totalNoCost)}
                  </Text>
                </View>
                <View style={styles.colFigure}>
                  <Text style={styles.totalText}>
                    {costFigure(data.totalResult, totalNoCost)}
                  </Text>
                </View>
              </>
            )}
          </View>

          {/* Quanto das vendas está sem custo conhecido */}
          {withCost && (data.totalUnknownCostValue ?? 0) > 0 && (
            <UnknownCostNote value={data.totalUnknownCostValue ?? 0} />
          )}
        </View>
        <PdfFooter signature={exportSignature} />
      </Page>
    </Document>
  )
}
