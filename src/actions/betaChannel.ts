'use server'

import { domainCall } from './domain-call'

/**
 * A chave da versão beta por empresa, em Super Admin › Gerenciar contas
 * (plano de 02/12/2026). Com ela ligada, todos os usuários da empresa entram
 * pela versão beta; desligada, voltam à versão de sempre.
 */

export interface BetaCompanyStatus {
  enabled: boolean
  since: string | null
  /** A API que respondeu é a do beta. */
  betaApi: boolean
  /** A versão beta está no ar, e a chave pode ser ligada. */
  betaOpen: boolean
}

export async function fetchBetaStatus(companyId: string) {
  return domainCall<BetaCompanyStatus>((api) =>
    api.get(`/admin/beta/companies/${companyId}`),
  )
}

export async function setBetaCompany(companyId: string, enabled: boolean) {
  return domainCall<BetaCompanyStatus>((api) =>
    api.put(`/admin/beta/companies/${companyId}`, { enabled }),
  )
}
