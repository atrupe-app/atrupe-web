// De onde veio a resposta (15/12/2026): as consultas que o assistente fez,
// com o período, na linha "Consultado: …" embaixo da resposta. Assim a
// pessoa sabe em que dados confiar e o que conferir.

import type { AiToolCall, AiToolPeriod } from '@/types/ai-chat'

const TOOL_LABELS: Record<string, string> = {
  get_sales_summary: 'Resumo de vendas',
  get_sales_top_clients: 'Clientes que mais compraram',
  get_sales_top_products: 'Produtos mais vendidos',
  get_commission_summary: 'Comissões',
  get_financial_summary: 'Resumo financeiro',
  get_financial_table: 'Lançamentos financeiros',
  get_cash_flow_summary: 'Fluxo de caixa',
  get_cash_status: 'Caixa',
  get_cash_front_queue: 'Fila da frente de caixa',
  get_client_credit: 'Crédito do cliente',
  query_operational_metrics: 'Indicadores da operação',
  search_operational_records: 'Registros da operação',
  get_operational_record_details: 'Detalhe do registro',
  query_registration_metrics: 'Indicadores dos cadastros',
  search_registration_records: 'Cadastros',
  get_registration_record_details: 'Detalhe do cadastro',
  list_registration_issues: 'Cadastros incompletos',
  get_follow_up_today: 'Acompanhamento de hoje',
  get_lost_reasons_summary: 'Motivos de perda',
  get_report_menu: 'Relatórios',
  search_help_content: 'Ajuda do Atrupe',
  get_fiscal_setup_context: 'Configuração fiscal',
  check_fiscal_setup: 'Conferência da nota fiscal',
  get_recent_invoice_rejections: 'Notas recusadas',
  get_company_basic_context: 'Dados da empresa',
}

// "2026-12-01" → "01/12/2026"
const date = (iso: string) => iso.split('-').reverse().join('/')

// "01/12 a 15/12/2026", "desde 01/12/2026", "até 15/12/2026"
export const periodText = ({ startDate, endDate }: AiToolPeriod) => {
  if (startDate && endDate) {
    if (startDate === endDate) return date(startDate)
    const sameYear = startDate.slice(0, 4) === endDate.slice(0, 4)
    const start = sameYear ? date(startDate).slice(0, 5) : date(startDate)
    return `${start} a ${date(endDate)}`
  }
  if (startDate) return `desde ${date(startDate)}`
  if (endDate) return `até ${date(endDate)}`
  return ''
}

/** As consultas que deram certo, sem repetir; as propostas têm o cartão. */
export function sourcesOf(toolCalls?: AiToolCall[] | null): string[] {
  const sources: string[] = []
  for (const tool of toolCalls || []) {
    const label = TOOL_LABELS[tool.name]
    if (tool.status !== 'success' || !label) continue
    const period = tool.period ? periodText(tool.period) : ''
    const source = period ? `${label} (${period})` : label
    if (!sources.includes(source)) sources.push(source)
  }
  return sources
}
