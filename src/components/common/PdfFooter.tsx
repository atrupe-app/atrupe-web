'use client'

import { StyleSheet, Text, View } from '@react-pdf/renderer'
import {
  formatExportSignature,
  formatGeneratedAt,
  type ExportSignature,
} from '@/lib/export-signature'

const styles = StyleSheet.create({
  footer: {
    position: 'absolute',
    bottom: 12,
    left: 30,
    right: 30,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    fontSize: 7,
    color: '#667085',
  },
  page: {
    fontSize: 8,
  },
})

interface Props {
  /** A identificação da conta, do usuário e da data (SEG-3): documentos internos. */
  signature?: ExportSignature
  /** Só a data (o que vai para o cliente). */
  generatedAt?: Date
}

/**
 * O rodapé fixo de toda página do PDF: a identificação de quem gerou (SEG-3,
 * 03/12/2026) à esquerda e o número da página à direita. Com `signature`,
 * "Exportado de {empresa} por {usuário} em {data}"; com `generatedAt`, só
 * "Gerado em {data}"; sem os dois, só a página.
 */
export function PdfFooter({ signature, generatedAt }: Props) {
  const line = signature
    ? formatExportSignature(signature)
    : generatedAt
      ? formatGeneratedAt(generatedAt)
      : ''
  return (
    <View style={styles.footer} fixed>
      <Text>{line}</Text>
      <Text
        style={styles.page}
        render={({ pageNumber, totalPages }) =>
          `Página ${pageNumber} de ${totalPages}`
        }
      />
    </View>
  )
}
