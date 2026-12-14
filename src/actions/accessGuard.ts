'use server'

// Bloqueio por acesso automatizado (seguranca.md, SEG-4, 02/12/2026): os
// bloqueios, os sinais vistos e a configuração de cada sinal.

import apiInstance from '@/lib/api'

export type AccessSignal =
  | 'AUTOMATED_BROWSER'
  | 'TRAP'
  | 'SCREEN_TRAP'
  | 'NO_CLIENT_SIGNATURE'
  | 'FAST_PAGING'
  | 'VOLUME'
  | 'PAGE_ABOVE_LIMIT'
  | 'MANY_MODULES'
  | 'MANY_EXPORTS'

export type AccessMode = 'block' | 'observe' | 'off'

export interface AccessSignupHint {
  kind: 'PHONE' | 'EMAIL_DOMAIN' | 'IP'
  label: string
  value: string
  companyId: string
  companyName: string | null
  blockedAt: string | null
}

export interface AccessBlockRow {
  id: string
  companyId: string | null
  userId: string | null
  signal: AccessSignal
  signalLabel: string
  detail: string
  createdAt: string
  releasedAt: string | null
  releaseNote: string | null
  userName: string | null
  userEmail: string | null
  companyName: string | null
  /** A segunda vez da empresa (12/12/2026): a instrução é não liberar. */
  definitive?: boolean
  /** Quantas vezes a empresa já foi bloqueada, contando esta. */
  companyBlocks?: number
  /** Indícios do cadastro: só informação, não bloqueiam. */
  signupHints?: AccessSignupHint[]
}

export interface AccessSignalRow {
  id: string
  companyId: string | null
  userId: string | null
  signal: AccessSignal
  signalLabel: string
  mode: AccessMode
  detail: string
  path: string | null
  createdAt: string
  userName: string | null
  companyName: string | null
}

export interface AccessGuardConfig {
  modes: Record<AccessSignal, AccessMode>
  pagingCount: number
  pagingSeconds: number
  perMinute: number
  pageLimit: number
  modulesCount: number
  modulesSeconds: number
  exportsCount: number
  exportsMinutes: number
}

type Result<T> =
  | { success: true; data: T }
  | { success: false; message: string }

const messageOf = (error: unknown, fallback: string) => {
  const data = (error as { response?: { data?: Record<string, unknown> } })
    ?.response?.data
  const userMessage = data?.userMessage as
    | { message?: string | string[] }
    | string
    | undefined
  const raw =
    (typeof userMessage === 'string' ? userMessage : userMessage?.message) ??
    (data?.message as string | string[] | undefined)
  return (Array.isArray(raw) ? raw[0] : raw) || fallback
}

async function call<T>(
  request: (
    api: Awaited<ReturnType<typeof apiInstance>>,
  ) => Promise<{ data: T }>,
  fallback: string,
): Promise<Result<T>> {
  try {
    const api = await apiInstance()
    const res = await request(api)
    return { success: true, data: res.data }
  } catch (error) {
    const digest = (error as { digest?: unknown })?.digest
    if (typeof digest === 'string' && digest.startsWith('NEXT_REDIRECT')) {
      throw error
    }
    return { success: false, message: messageOf(error, fallback) }
  }
}

export const fetchAccessBlocks = async (all = false) =>
  call<AccessBlockRow[]>(
    (api) => api.get('/access-guard/blocks', { params: { all } }),
    'Não foi possível carregar os bloqueios.',
  )

export const fetchAccessSignals = async () =>
  call<AccessSignalRow[]>(
    (api) => api.get('/access-guard/signals'),
    'Não foi possível carregar os sinais.',
  )

export const fetchAccessConfig = async () =>
  call<AccessGuardConfig>(
    (api) => api.get('/access-guard/config'),
    'Não foi possível carregar a configuração.',
  )

export const saveAccessConfig = async (config: AccessGuardConfig) =>
  call<AccessGuardConfig>(
    (api) => api.put('/access-guard/config', config),
    'Não foi possível salvar a configuração.',
  )

export const releaseAccessBlock = async (id: string, note: string) =>
  call<AccessBlockRow>(
    (api) => api.post(`/access-guard/blocks/${id}/release`, { note }),
    'Não foi possível desbloquear.',
  )

/** Os bloqueios da empresa, para o administrador dela. */
export const fetchCompanyAccessBlocks = async () =>
  call<AccessBlockRow[]>(
    (api) => api.get('/access-guard/company'),
    'Não foi possível carregar os bloqueios.',
  )
