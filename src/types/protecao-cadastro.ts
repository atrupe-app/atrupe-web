/** Espelha atrupe-back/src/core/signup-protection. */

export type MotivoDaAnalise =
  | 'AUTOMATION'
  | 'DUPLICATE_PHONE'
  | 'SHARED_IP'
  | 'BLOCKED_DOMAIN'
  | 'TOUR'
  | 'MANUAL'

export interface ReasonDaAnalise {
  code: MotivoDaAnalise
  stage: 'SIGNUP' | 'LOGIN' | 'NAVIGATION' | 'MANUAL'
  detail: string
  at: string
}

export interface ContaEmAnalise {
  companyId: string
  companyName: string
  companyCreatedAt: string | null
  status: 'BLOCKED' | 'RELEASED'
  reasons: ReasonDaAnalise[]
  blockedAt: string | null
  releasedAt: string | null
  decidedByName: string | null
  note: string | null
  signup: {
    email: string
    phoneDigits: string | null
    ipAddress: string | null
    userAgent: string | null
    termsVersion: number
    acceptedAt: string
  } | null
  screensOpened: number
}

export interface TelaAberta {
  path: string
  createdAt: string
}

/**
 * O que ficou das regras do cadastro depois de 12/12/2026: a análise
 * automática das contas em teste saiu (a leitura automatizada é da SEG-4).
 */
export interface RegrasDoCadastro {
  corporateEmailRequired: boolean
  allowedEmails: string[]
  exemptEmailDomains: string[]
}
