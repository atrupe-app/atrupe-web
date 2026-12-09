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

export interface RegrasDoCadastro {
  corporateEmailRequired: boolean
  blockOnSuspicion: boolean
  rules: {
    automation: boolean
    duplicatePhone: boolean
    sharedIp: boolean
    blockedDomain: boolean
    tour: boolean
  }
  tour: { windowMinutes: number; minScreens: number; maxWrites: number }
  sharedIpDays: number
  blockedEmailDomains: string[]
  allowedEmails: string[]
  exemptEmailDomains: string[]
}
