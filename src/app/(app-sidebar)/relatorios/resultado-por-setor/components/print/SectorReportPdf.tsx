'use client'

import { Page, Text, View, Document, StyleSheet } from '@react-pdf/renderer'

// Components
import { PdfHeader } from '@/components/common/PdfHeader'
import { PdfFooter } from '@/components/common/PdfFooter'
import type { ExportSignature } from '@/lib/export-signature'

// Types
import type { SectorReportPdfData, SectorPdfSector } from '../../pdf-types'

// Utils
import { formatCurrencyToBrl } from '@/lib/utils'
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
  title: {
    fontSize: 10,
    color: '#667085',
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#1D2939',
    marginBottom: 15,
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
  colSector: { width: '70%' },
  colValue: { width: '30%', textAlign: 'right' },
  // Com o custo (01/01/2027): setor; a venda por natureza (máquina e mão de
  // obra, material e terceirizado); vendas, custo e resultado
  colSectorNarrow: { width: '28%' },
  colFigure: { width: '12%', textAlign: 'right' },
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
  cellValue: {
    fontSize: 9,
    color: '#1D2939',
    textAlign: 'right',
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
  totalValue: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#1D2939',
    textAlign: 'right',
  },
  // Com o custo são seis colunas de valor: em corpo 8, para o valor de
  // centenas de milhares caber na coluna. No corpo 10 do total, os valores
  // encostavam um no outro (02/01/2027)
  figureValue: {
    fontSize: 8,
    color: '#1D2939',
    textAlign: 'right',
  },
  figureTotal: {
    fontSize: 8,
    fontWeight: 'bold',
    color: '#1D2939',
    textAlign: 'right',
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
  data: SectorReportPdfData
}

export function SectorReportPdf({ data, exportSignature }: Props) {
  // A API manda o custo só com a base de custos e a permissão do resultado
  const withCost = data.generalCost !== undefined
  const sectorCol = withCost ? styles.colSectorNarrow : styles.colSector
  const valueCol = withCost ? styles.colFigure : styles.colValue
  const valueText = withCost ? styles.figureValue : styles.cellValue
  const totalText = withCost ? styles.figureTotal : styles.totalValue

  // Sem nenhum custo conhecido, o custo e o resultado saem com `-`
  const generalNoCost = costUnknown(
    data.generalCost,
    data.generalUnknownCostValue,
  )

  const renderSector = (sector: SectorPdfSector) => (
    <View key={sector.id} style={styles.tableRow} wrap={false}>
      <View style={sectorCol}>
        <Text style={styles.cellText}>
          {sector.isActive === false ? `${sector.name} (inativo)` : sector.name}
        </Text>
      </View>
      {withCost &&
        [sector.work, sector.material, sector.outsourced].map((part, index) => (
          <View key={index} style={styles.colFigure}>
            <Text style={valueText}>
              {formatCurrencyToBrl(part?.value ?? 0)}
            </Text>
          </View>
        ))}
      <View style={valueCol}>
        <Text style={valueText}>{formatCurrencyToBrl(sector.value)}</Text>
      </View>
      {withCost && (
        <>
          <View style={styles.colFigure}>
            <Text style={valueText}>
              {costFigure(
                sector.cost,
                costUnknown(sector.cost, sector.unknownCostValue),
              )}
            </Text>
          </View>
          <View style={styles.colFigure}>
            <Text style={valueText}>
              {costFigure(
                sector.result,
                costUnknown(sector.cost, sector.unknownCostValue),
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
          <Text style={styles.title}>Relatório</Text>
          <Text style={styles.subtitle}>Resultados por Setor</Text>

          {/* Table Header */}
          <View style={styles.tableHeader} fixed>
            <View style={sectorCol}>
              <Text style={styles.tableHeaderCell}>SETOR</Text>
            </View>
            {withCost &&
              ['SERVIÇO', 'MATERIAL', 'TERCEIRIZADO'].map((label) => (
                <View key={label} style={styles.colFigure}>
                  <Text style={styles.tableHeaderCell}>{label}</Text>
                </View>
              ))}
            <View style={valueCol}>
              <Text style={styles.tableHeaderCell}>VENDAS</Text>
            </View>
            {withCost && (
              <>
                <View style={styles.colFigure}>
                  <Text style={styles.tableHeaderCell}>CUSTO</Text>
                </View>
                <View style={styles.colFigure}>
                  <Text style={styles.tableHeaderCell}>RESULTADO</Text>
                </View>
              </>
            )}
          </View>

          {/* Sector Rows */}
          {data.sectors.map(renderSector)}

          {/* Total Row */}
          <View style={styles.totalRow} wrap={false}>
            <View style={sectorCol}>
              <Text style={styles.totalText}>TOTAL GERAL</Text>
            </View>
            {withCost &&
              [
                data.generalWork,
                data.generalMaterial,
                data.generalOutsourced,
              ].map((part, index) => (
                <View key={index} style={styles.colFigure}>
                  <Text style={totalText}>
                    {formatCurrencyToBrl(part?.value ?? 0)}
                  </Text>
                </View>
              ))}
            <View style={valueCol}>
              <Text style={totalText}>
                {formatCurrencyToBrl(data.generalTotal)}
              </Text>
            </View>
            {withCost && (
              <>
                <View style={styles.colFigure}>
                  <Text style={totalText}>
                    {costFigure(data.generalCost, generalNoCost)}
                  </Text>
                </View>
                <View style={styles.colFigure}>
                  <Text style={totalText}>
                    {costFigure(data.generalResult, generalNoCost)}
                  </Text>
                </View>
              </>
            )}
          </View>

          {/* Quanto das vendas está sem custo conhecido */}
          {withCost && (data.generalUnknownCostValue ?? 0) > 0 && (
            <UnknownCostNote value={data.generalUnknownCostValue ?? 0} />
          )}
        </View>
        <PdfFooter signature={exportSignature} />
      </Page>
    </Document>
  )
}
