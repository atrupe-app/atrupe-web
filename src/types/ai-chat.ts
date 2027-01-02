// O assistente de IA (área 11; seção 9 do documento de 28/10/2026): o chat,
// o acesso pelo plano e pela cota, e as propostas que a IA faz e a pessoa
// confirma (Aplicar) ou descarta. Valores em centavos.

export type AiToolCallStatus = 'success' | 'denied' | 'error'

export type AiMessageRole = 'user' | 'assistant' | 'tool' | 'system'

export interface AiConversation {
  id: string
  title: string
  createdAt: string
  updatedAt: string
}

// O período que a consulta usou, em AAAA-MM-DD
export interface AiToolPeriod {
  startDate?: string
  endDate?: string
}

export interface AiToolCall {
  name: string
  status: AiToolCallStatus
  // A ferramenta que propôs algo traz o id da proposta, para o cartão
  actionId?: string
  period?: AiToolPeriod
}

export type AiFeedbackValue = 'up' | 'down'

export interface AiMessage {
  id: string
  role: AiMessageRole
  content: string
  toolCalls?: AiToolCall[] | null
  // Na resposta: as sugestões do próximo passo e a avaliação da pessoa
  metadata?: {
    suggestions?: string[]
    feedback?: { value?: AiFeedbackValue; comment?: string } | null
    [key: string]: unknown
  } | null
  createdAt: string
}

// A cota do mês da empresa: `limit` nulo = sem limite
export interface AiQuota {
  used: number
  limit: number | null
  renewsAt: string
}

// PROVIDER_OFF: o serviço de IA está fora do ar; o botão fica apagado
export type AiAccessReason =
  | 'SYSTEM_OFF'
  | 'NOT_IN_PLAN'
  | 'PROVIDER_OFF'
  | 'QUOTA_EXCEEDED'

export interface AiAccessStatus {
  enabled: boolean
  reason?: AiAccessReason
  quota: AiQuota | null
}

export type AiActionType =
  | 'QUOTATION_DRAFT'
  | 'QUICK_SALE_DRAFT'
  | 'ITEM_DESCRIPTION'
  | 'FINANCIAL_CATEGORY'
  | 'NEXT_CONTACT'

export type AiActionStatus =
  | 'PROPOSED'
  | 'APPLYING'
  | 'APPLIED'
  | 'DISCARDED'
  | 'EXPIRED'
  | 'FAILED'

// O que a resposta do chat traz de cada proposta
export interface AiActionSummary {
  id: string
  type: AiActionType
  summary: string
}

export interface AiChatResponse {
  conversationId: string
  // A resposta guardada: é por ela que a pessoa avalia
  messageId?: string
  message: string
  sources?: string[]
  toolCalls?: AiToolCall[]
  actions?: AiActionSummary[]
  // O próximo passo que a resposta sugere, pronto para enviar
  suggestions?: string[]
}

// --- O resumo do dia, o valor do mês e a transcrição -------------------------

// Um aviso do resumo do dia: "attention" pede ação hoje, "info" é para
// acompanhar. `ask` é a pergunta pronta para o assistente
export interface AiDailyItem {
  key: string
  tone: 'attention' | 'info'
  count: number
  title: string
  detail?: string
  // Sem a tela para abrir (falta a permissão), o aviso é só a frase
  href?: string
  ask?: string
  // A marca de cada registro por trás do aviso: volta à API como veio, para
  // o que entrar depois seguir como novo
  refs: string[]
  // Pede ação e tem registro que a pessoa ainda não viu: vira balão
  isNew: boolean
}

export interface AiDailySummary {
  date: string
  items: AiDailyItem[]
  // Quantos avisos pedem ação hoje (o número no botão do assistente)
  attention: number
  // A pessoa ligou o resumo da manhã por e-mail
  morningEmail: boolean
}

// O que a pessoa faz com um aviso: seen (viu), resolved ("Resolvido"),
// tomorrow ("Lembrar amanhã") e reopen ("Desfazer")
export type AiNoticeAction = 'seen' | 'resolved' | 'tomorrow' | 'reopen'

// O que o assistente fez pela empresa no mês: as propostas aplicadas por tipo
export interface AiValueSummary {
  month: string
  messages: number
  applied: Partial<Record<AiActionType, number>>
  appliedTotal: number
}

// O áudio ou a foto do pedido em texto, para a pessoa conferir
export interface AiTranscription {
  kind: 'audio' | 'image'
  text: string
}

// O painel de qualidade do mês (Super Admin)
export type AiGapKind =
  | 'tool_denied'
  | 'tool_error'
  | 'help_not_found'
  | 'no_answer'

export interface AiQualityItem {
  id: string
  at: string
  company: string | null
  question: string | null
  answer: string | null
  // down, blocked e os tipos de lacuna
  reasons: string[]
  comment: string | null
  safetyCategories: string[]
}

export interface AiQuality {
  month: string
  totals: {
    answers: number
    up: number
    down: number
    blocked: number
    gaps: Partial<Record<AiGapKind, number>>
  }
  items: AiQualityItem[]
}

// --- As propostas -----------------------------------------------------------

export type DraftItemStatus =
  | 'OK'
  | 'NEEDS_CHOICE'
  | 'NEEDS_MEASURE'
  | 'BASE_PRODUCT'

export interface DraftCandidate {
  id: string
  name: string
  code: string | null
  unit: string
}

export interface DraftItem {
  // O trecho original do pedido
  text: string
  status: DraftItemStatus
  productId?: string
  productName?: string
  // A unidade comercial: un, m2, m, kg, l, h, km
  unit?: string
  quantity: number
  // Largura e altura em metros (produto em m²)
  width?: number
  height?: number
  // A medida nas outras unidades (m, kg, l, km, h), por unidade
  measure?: number
  variationId?: string
  variationName?: string
  description?: string
  technicalDescription?: string
  // Centavos; fora quando a pessoa não vê valores
  unitPrice?: number
  total?: number
  rules?: string[]
  // O que falta para aplicar
  missing?: string
  candidates?: DraftCandidate[]
  variations?: { id: string; name: string }[]
}

export interface QuotationDraftPayload {
  client: {
    id: string | null
    name: string | null
    match: 'EXACT' | 'NEEDS_CHOICE' | 'NONE'
    candidates?: { id: string; name: string }[]
  }
  deliveryDate: string | null
  notes: string | null
  target: 'NEW' | 'CURRENT'
  quotationId: string | null
  quickSale: boolean
  items: DraftItem[]
  total?: number
  warnings: string[]
}

// O que a pessoa mudou no cartão antes de aplicar
export interface QuotationDraftEdits {
  clientId?: string | null
  deliveryDate?: string | null
  items?: {
    index: number
    removed?: boolean
    productId?: string
    variationId?: string
    quantity?: number
    width?: number
    height?: number
    measure?: number
  }[]
}

export interface ItemDescriptionPayload {
  target: 'QUOTATION_ITEM' | 'PRODUCT'
  id: string
  quotationId: string | null
  name: string
  current: string | null
  proposed: string
}

export interface FinancialCategoryPayload {
  description: string
  payableId: string | null
  suggestion: {
    natureId: string
    natureName: string | null
    subCategoryId: string | null
    subCategoryName: string | null
    supplierId: string | null
    supplierName: string | null
  } | null
  confidence: 'HIGH' | 'LOW'
  basis: { similar: number; examples: string[] }
  warnings: string[]
}

export interface NextContactPayload {
  quotationId: string
  quotationNumber: number | null
  clientName: string | null
  nextContactAt: string
  note: string | null
  current: { nextContactAt: string | null; note: string | null }
}

export type AiActionPayload =
  | QuotationDraftPayload
  | ItemDescriptionPayload
  | FinancialCategoryPayload
  | NextContactPayload

export interface AiAction {
  id: string
  type: AiActionType
  status: AiActionStatus
  payload: AiActionPayload
  // O resultado de aplicar (os ids criados) ou o erro da falha
  result: Record<string, unknown> | null
  expiresAt: string
  appliedAt: string | null
  createdAt: string
}
