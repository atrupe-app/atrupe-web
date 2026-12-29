'use server'

import apiInstance from '@/lib/api'
import { cookies } from 'next/headers'
import { clientMeta, domainCall } from './domain-call'
import { COOKIE_DO_VALE, lerVale } from '@/lib/provedores-de-entrada'
import type {
  ContaEmAnalise,
  RegrasDoCadastro,
  TelaAberta,
} from '@/types/protecao-cadastro'
import type { OrigemDoCadastro } from '@/lib/origem-do-cadastro'

/**
 * A proteção do cadastro de teste (09/12/2026): o cadastro com o e-mail da
 * empresa e o aceite dos Termos, as telas abertas pelas contas em teste e as
 * telas do Super Admin. As ações preservam o código do erro (EMAIL_NOT_CORPORATE,
 * TERMS_OUTDATED, TURNSTILE_FAILED...), que as telas usam.
 */

export interface IniciarCadastroInput {
  email: string
  name: string
  companyName: string
  phone: string
  turnstileToken?: string
  automation?: boolean
  /** De qual anúncio ou canal a pessoa veio (cookies do site ou o link). */
  origin?: OrigemDoCadastro
}

/** Primeiro passo: confere o e-mail e o robô, e envia o código. */
export async function iniciarCadastro(data: IniciarCadastroInput) {
  return domainCall<{ canResendIn?: number; devToken?: string }>((api) =>
    api.post('/user', data),
  )
}

export interface ConcluirCadastroInput {
  name?: string
  email?: string
  company?: string
  mobile?: string
  password?: string
  oppref?: string
  gclid?: string
  utm?: Record<string, string>
  termsAccepted: boolean
  termsVersion?: number
  automation?: boolean
}

/** Último passo: cria a conta e o teste, com o aceite dos Termos. */
export async function concluirCadastro(data: ConcluirCadastroInput) {
  return domainCall<{
    message: string
    eventId?: string
    underReview?: boolean
    /** A conta começa no beta: ela entra pelo endereço do beta. */
    beta?: boolean
  }>((api) => api.post('/user/create-password', data))
}

export interface ConcluirCadastroPeloProvedorInput {
  name: string
  company: string
  mobile: string
  oppref?: string
  gclid?: string
  utm?: Record<string, string>
  /** De qual anúncio ou canal a pessoa veio, como no cadastro por e-mail. */
  origin?: OrigemDoCadastro
  termsAccepted: boolean
  termsVersion?: number
  automation?: boolean
  turnstileToken?: string
}

/**
 * O cadastro pelo Google ou pela Microsoft (17/12/2026): cria a conta e o
 * teste com o vale que a entrada pelo provedor deixou no cookie. O e-mail é o
 * do vale: a tela não o envia. Com a conta criada, o vale sai.
 */
export async function concluirCadastroPeloProvedor(
  data: ConcluirCadastroPeloProvedorInput,
) {
  const jar = cookies()
  const voucher = jar.get(COOKIE_DO_VALE)?.value
  const vale = lerVale(voucher)
  if (!voucher || !vale) {
    return {
      success: false as const,
      code: 'PROVIDER_SIGNUP_EXPIRED',
      message:
        'O cadastro expirou. Clique de novo no botão do Google ou da Microsoft.',
    }
  }
  const result = await domainCall<{
    message: string
    eventId?: string
    underReview?: boolean
    beta?: boolean
  }>(async (api) =>
    api.post(
      '/auth/provider/signup',
      { ...data, voucher },
      { headers: await clientMeta() },
    ),
  )
  if (result.success || result.code === 'PROVIDER_SIGNUP_EXPIRED') {
    jar.delete(COOKIE_DO_VALE)
  }
  return result.success
    ? { ...result, email: vale.email, provider: vale.provider }
    : result
}

/**
 * Uma tela aberta por uma conta em teste. Na suspeita, o backend bloqueia e
 * o cliente da API leva à tela de bloqueio; qualquer outro erro é ignorado,
 * porque a navegação não pode parar por isto.
 */
export async function registrarTela(path: string, automation: boolean) {
  try {
    const api = await apiInstance()
    await api.post('/signup-protection/page-view', { path, automation })
  } catch (error: unknown) {
    const digest = (error as { digest?: string })?.digest
    if (digest?.startsWith?.('NEXT_REDIRECT')) throw error
  }
}

/**
 * Os Termos de Uso do teste, sem sessão (tela do cadastro e /termos-de-uso).
 * O `entersBeta` diz se a conta nova começa no beta (09/12/2026).
 */
export async function buscarTermosDoTeste(): Promise<{
  version: number
  title: string
  html: string
  entersBeta: boolean
} | null> {
  const apiUrl = process.env.API_URL
  if (!apiUrl) return null
  try {
    const res = await fetch(`${apiUrl}/signup-protection/terms`, {
      next: { revalidate: 300 },
    })
    if (!res.ok) return null
    const body = await res.json()
    return typeof body?.version === 'number' && typeof body?.html === 'string'
      ? {
          version: body.version,
          title: body.title,
          html: body.html,
          entersBeta: body.entersBeta === true,
        }
      : null
  } catch {
    return null
  }
}

// ── Super Admin ───────────────────────────────────────────────────────────

export async function listarContasEmAnalise(status?: 'BLOCKED' | 'RELEASED') {
  return domainCall<ContaEmAnalise[]>((api) =>
    api.get('/signup-protection/reviews', {
      params: status ? { status } : undefined,
    }),
  )
}

export async function telasDaConta(companyId: string) {
  return domainCall<TelaAberta[]>((api) =>
    api.get(`/signup-protection/reviews/${companyId}/screens`),
  )
}

export async function liberarConta(companyId: string, note?: string) {
  return domainCall((api) =>
    api.post(`/signup-protection/reviews/${companyId}/release`, {
      note: note || undefined,
    }),
  )
}

export async function bloquearConta(companyId: string, note?: string) {
  return domainCall((api) =>
    api.post(`/signup-protection/reviews/${companyId}/block`, {
      note: note || undefined,
    }),
  )
}

export async function lerRegrasDoCadastro() {
  return domainCall<RegrasDoCadastro>((api) =>
    api.get('/signup-protection/settings'),
  )
}

export async function salvarRegrasDoCadastro(regras: RegrasDoCadastro) {
  return domainCall<RegrasDoCadastro>((api) =>
    api.put('/signup-protection/settings', regras),
  )
}
