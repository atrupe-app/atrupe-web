'use server'

import { revalidateTag } from 'next/cache'
import apiInstance from '@/lib/api'
import { LOGIN_PANEL_TAG, type LoginPanel } from '@/lib/login-panel'

export interface SystemSettingsData {
  environment: 'sandbox' | 'production'
  sandbox: { url: string; token: string }
  production: { url: string; token: string }
}

export interface UpdateSystemSettingsPayload {
  config: SystemSettingsData
  password?: string
}

/** Desligado, só para as contas escolhidas, ou para todas. */
export type AiAccessMode = 'off' | 'selected' | 'all'

export interface AiAccessSettingsData {
  mode: AiAccessMode
  companyIds: string[]
}

export async function updateSystemSettings(
  payload: UpdateSystemSettingsPayload,
) {
  const api = await apiInstance()

  try {
    const res = await api.put('/system-settings/asaas', payload)
    return {
      success: true,
      message: 'Configurações atualizadas',
      data: res.data,
    }
  } catch (error: unknown) {
    const err = error as {
      response?: {
        status?: number
        data?: {
          message?: string
          userMessage?: {
            message?: string
            statusCode?: number
          }
        }
      }
    }
    const userMessage = err?.response?.data?.userMessage
    const message =
      userMessage?.message ||
      err?.response?.data?.message ||
      'Erro ao salvar configurações.'

    return {
      success: false,
      code: userMessage?.statusCode || err?.response?.status || 500,
      message,
    }
  }
}

export async function updateAiAccessSettings(payload: AiAccessSettingsData) {
  const api = await apiInstance()

  try {
    const res = await api.put('/system-settings/ai-access', payload)
    return {
      success: true,
      message: 'Acesso ao Assistente IA atualizado',
      data: res.data as AiAccessSettingsData,
    }
  } catch (error: unknown) {
    const err = error as {
      response?: {
        status?: number
        data?: {
          message?: string
          userMessage?: {
            message?: string
            statusCode?: number
          }
        }
      }
    }
    const userMessage = err?.response?.data?.userMessage
    return {
      success: false,
      code: userMessage?.statusCode || err?.response?.status || 500,
      message:
        userMessage?.message ||
        err?.response?.data?.message ||
        'Erro ao atualizar o acesso ao Assistente IA.',
    }
  }
}

/** Os provedores cuja chave o Super Admin guarda. */
export type AiKeyProvider = 'anthropic' | 'openai' | 'gemini'

/** Troca a chave de um provedor; `null` remove. Pede a senha de quem muda. */
export async function updateAiProviderKey(
  provider: AiKeyProvider,
  payload: { apiKey: string | null; password: string },
) {
  const api = await apiInstance()

  try {
    await api.put(`/ai/providers/${provider}/key`, payload)
    return { success: true as const }
  } catch (error: unknown) {
    const response = (
      error as {
        response?: {
          status?: number
          data?: {
            message?: string | string[]
            userMessage?: { message?: string | string[] } | string
          }
        }
      }
    )?.response
    const userMessage = response?.data?.userMessage
    const raw =
      (typeof userMessage === 'string' ? userMessage : userMessage?.message) ||
      response?.data?.message
    return {
      success: false as const,
      code: response?.status ?? 500,
      message:
        (Array.isArray(raw) ? raw[0] : raw) ||
        'Não foi possível salvar a chave.',
    }
  }
}

/**
 * Alíquota interna do ICMS por UF, usada no cálculo do Regime Normal (DIFAL,
 * ST e a "ALQ intra" da MVA ajustada).
 *
 * `origem` diz se o valor veio do padrão do sistema ou de ajuste do superadmin;
 * `revisado` diz se o padrão foi conferido na legislação estadual. Enviar
 * `null` numa UF remove o ajuste e volta ao padrão.
 */
export interface IcmsAliquotaInterna {
  uf: string
  aliquota: number
  origem: 'padrao' | 'ajustado'
  revisado: boolean
}

export async function updateIcmsAliquotas(
  aliquotas: Record<string, number | null>,
) {
  const api = await apiInstance()

  try {
    const res = await api.put('/system-settings/icms-aliquotas-internas', {
      aliquotas,
    })
    return {
      success: true,
      message: 'Alíquotas atualizadas',
      data: res.data as IcmsAliquotaInterna[],
    }
  } catch (error: unknown) {
    const err = error as {
      response?: {
        status?: number
        data?: {
          message?: string
          userMessage?: { message?: string; statusCode?: number }
        }
      }
    }
    const userMessage = err?.response?.data?.userMessage
    return {
      success: false,
      code: userMessage?.statusCode || err?.response?.status || 500,
      message:
        userMessage?.message ||
        err?.response?.data?.message ||
        'Erro ao atualizar as alíquotas internas de ICMS.',
    }
  }
}

/**
 * A imagem e os avisos ao lado do login (Super Admin › Sistema › Tela de
 * entrada). Salvo, limpa o cache da tela de login: o quadro novo aparece na
 * hora para todo mundo.
 */
export async function updateLoginPanel(payload: LoginPanel) {
  const api = await apiInstance()

  try {
    const res = await api.put('/login-panel', payload)
    revalidateTag(LOGIN_PANEL_TAG)
    return { success: true as const, data: res.data as LoginPanel }
  } catch (error: unknown) {
    const err = error as {
      response?: {
        data?: {
          message?: string | string[]
          userMessage?: { message?: string | string[] } | string
        }
      }
    }
    const userMessage = err?.response?.data?.userMessage
    const raw =
      (typeof userMessage === 'string' ? userMessage : userMessage?.message) ||
      err?.response?.data?.message
    return {
      success: false as const,
      message:
        (Array.isArray(raw) ? raw[0] : raw) ||
        'Não foi possível salvar a tela de entrada.',
    }
  }
}
