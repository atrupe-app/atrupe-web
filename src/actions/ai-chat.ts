'use server'

// O assistente de IA: as rotas /ai da API. O acesso vem do plano
// (ai_assistant), da chave global e da cota do mês; a cota estourada volta
// 429. As propostas (seção 9 do documento de 28/10/2026) a tela confirma ou
// descarta; o servidor aplica pelos serviços das telas.

import apiInstance from '@/lib/api'
import { getItem, createItemNew, putItemNew } from '@/actions/_cruds'
import type {
  AiQuota,
  AiAction,
  AiMessage,
  AiQuality,
  AiConversation,
  AiChatResponse,
  AiAccessStatus,
  AiNoticeAction,
  AiFeedbackValue,
  AiTranscription,
  QuotationDraftEdits,
} from '@/types/ai-chat'

const BASE_ROUTE = '/ai'

export async function getAiAccessStatus(): Promise<AiAccessStatus> {
  const api = await apiInstance()
  const res = await api.get(`${BASE_ROUTE}/access-status`)
  return res.data
}

// A falha volta como dado, e não como erro: em produção o erro da action
// chega à tela sem a mensagem da API
export type AiChatFailure = {
  failed: true
  status?: number
  message: string
  quota?: AiQuota
}

export async function sendAiChatMessage(data: {
  message: string
  conversationId?: string
  context?: {
    currentPath?: string
    quotationId?: string
    quotationItemId?: string
    productId?: string
    payableId?: string
  }
}): Promise<AiChatResponse | AiChatFailure> {
  try {
    const api = await apiInstance()
    const res = await api.post(`${BASE_ROUTE}/chat`, data)
    return res.data
  } catch (error) {
    const response = (
      error as {
        response?: {
          status?: number
          data?: { message?: string; quota?: AiQuota }
        }
      }
    ).response
    return {
      failed: true,
      status: response?.status,
      message:
        response?.data?.message ||
        'Não foi possível enviar a mensagem para a IA.',
      quota: response?.data?.quota,
    }
  }
}

export async function getAiConversations(): Promise<AiConversation[]> {
  const api = await apiInstance()
  const res = await api.get(`${BASE_ROUTE}/conversations`)
  return res.data
}

export async function getAiMessages(
  conversationId: string,
): Promise<AiMessage[]> {
  const api = await apiInstance()
  const res = await api.get(
    `${BASE_ROUTE}/conversations/${conversationId}/messages`,
  )
  return res.data
}

export async function deleteAiConversation(
  conversationId: string,
): Promise<{ success: boolean }> {
  const api = await apiInstance()
  const res = await api.delete(`${BASE_ROUTE}/conversations/${conversationId}`)
  return res.data
}

// O consumo do assistente por empresa no mês (só superadmin)
export type AiUsageRow = {
  companyId: string
  companyName: string | null
  messages: number
  promptTokens: number
  completionTokens: number
  costUsd: number
  actionsProposed: number
  actionsApplied: number
  applyRate: number | null
}

export type AiUsage = {
  month: string
  companies: AiUsageRow[]
  totals: {
    companies: number
    messages: number
    promptTokens: number
    completionTokens: number
    costUsd: number
    actionsProposed: number
    actionsApplied: number
  }
}

export const getAiUsage = async (month?: string) => {
  const res = await getItem({
    route: `${BASE_ROUTE}/usage`,
    params: month ? { month } : undefined,
  })
  if (!res.success) {
    return { success: false, data: null, message: res.message }
  }
  return { success: true, data: res.data as AiUsage, message: '' }
}

// --- As propostas -----------------------------------------------------------

export const getAiAction = async (id: string) => {
  const res = await getItem({ route: `${BASE_ROUTE}/actions/${id}` })
  if (!res.success) {
    return { success: false, data: null, message: res.message }
  }
  return { success: true, data: res.data as AiAction, message: '' }
}

// Aplicar grava pelos serviços das telas; `edited` é o que a pessoa mudou no
// cartão. A recusa da regra (falta escolher) volta com a mensagem
export const applyAiAction = async ({
  id,
  edited,
}: {
  id: string
  edited?: QuotationDraftEdits | Record<string, unknown>
}) => {
  const res = await createItemNew({
    route: `${BASE_ROUTE}/actions/${id}/apply`,
    data: edited ? { edited } : {},
  })
  if (!res.success) {
    return { success: false, data: null, message: res.message }
  }
  return {
    success: true,
    data: (res.data || {}) as Record<string, unknown>,
    message: '',
  }
}

export const discardAiAction = async (id: string) => {
  const res = await createItemNew({
    route: `${BASE_ROUTE}/actions/${id}/discard`,
    data: {},
  })
  if (!res.success) {
    return { success: false, data: null, message: res.message }
  }
  return { success: true, data: res.data, message: '' }
}

// --- A avaliação, a qualidade e a transcrição ---------------------------------

// A avaliação de uma resposta; null tira a avaliação
export const sendAiFeedback = async ({
  messageId,
  value,
  comment,
}: {
  messageId: string
  value: AiFeedbackValue | null
  comment?: string
}) => {
  const res = await createItemNew({
    route: `${BASE_ROUTE}/messages/${messageId}/feedback`,
    data: { value: value ?? 'none', ...(comment ? { comment } : {}) },
  })
  return { success: res.success, message: res.success ? '' : res.message }
}

// --- Os avisos ---------------------------------------------------------------

// O que a pessoa fez com um ou mais avisos do dia; vale só para ela
export const markAiNotices = async (
  action: AiNoticeAction,
  items: { key: string; refs: string[] }[],
) => {
  const res = await createItemNew({
    route: `${BASE_ROUTE}/notices`,
    data: { action, items },
  })
  return { success: res.success, message: res.success ? '' : res.message }
}

// O resumo da manhã no e-mail do login da própria pessoa
export const setAiMorningEmail = async (enabled: boolean) => {
  const res = await putItemNew({
    route: `${BASE_ROUTE}/notices/email`,
    data: { enabled },
  })
  return { success: res.success, message: res.success ? '' : res.message }
}

// O painel de qualidade do mês (só superadmin)
export const getAiQuality = async (month?: string) => {
  const res = await getItem({
    route: `${BASE_ROUTE}/quality`,
    params: month ? { month } : undefined,
  })
  if (!res.success) {
    return { success: false, data: null, message: res.message }
  }
  return { success: true, data: res.data as AiQuality, message: '' }
}

// O áudio ou a foto do pedido vira texto para a pessoa conferir. O
// formulário leva `file` e `purpose` (order: o "Montar com IA"; chat: o
// microfone do chat, só áudio). Conta uma mensagem na cota; a cota
// estourada volta 429. O arquivo não fica guardado
export const transcribeAiMedia = async (formData: FormData) => {
  const res = await createItemNew({
    route: `${BASE_ROUTE}/transcribe`,
    data: formData,
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  if (!res.success) {
    return {
      success: false,
      data: null,
      message: res.message,
      status: res.status as number | undefined,
    }
  }
  return { success: true, data: res.data as AiTranscription, message: '' }
}

// "Montar com IA": o texto do cliente vira a proposta, sem passar pelo chat.
// Conta uma mensagem na cota; a cota estourada volta 429
export const createAiQuotationDraft = async ({
  text,
  quotationId,
  sampleClient,
}: {
  text: string
  quotationId?: string
  // Sem cliente no pedido, vale o Cliente Exemplo (o primeiro orçamento)
  sampleClient?: boolean
}) => {
  const res = await createItemNew({
    route: `${BASE_ROUTE}/quotation-draft`,
    data: {
      text,
      ...(quotationId ? { quotationId } : {}),
      ...(sampleClient ? { sampleClient } : {}),
    },
  })
  if (!res.success) {
    return {
      success: false,
      data: null,
      message: res.message,
      status: res.status as number | undefined,
    }
  }
  return { success: true, data: res.data as AiAction, message: '' }
}
