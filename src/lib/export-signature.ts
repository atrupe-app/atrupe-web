// SEG-3: todo arquivo que sai do sistema (planilha, PDF, impressão) leva a
// identificação da conta, do usuário e da data, no rodapé. É o rastro de
// onde o arquivo veio e quem o tirou. O que vai para o cliente (proposta,
// O.S., contrato, recibo, comprovante) leva só a data (Maicol, 03/12/2026).

export interface ExportSignature {
  company: string
  user: string
  date: Date
}

const quando = (date: Date) =>
  date.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

/** "Exportado de {empresa} por {usuário} em {data e hora}". */
export function formatExportSignature(signature: ExportSignature) {
  // O superadmin exporta sem empresa: sai a marca (PO, 14/10/2026)
  return `Exportado de ${signature.company?.trim() || 'Atrupe'} por ${signature.user} em ${quando(signature.date)}`
}

/** "Gerado em {data e hora}": o que vai para o cliente. */
export function formatGeneratedAt(date = new Date()) {
  return `Gerado em ${quando(date)}`
}
