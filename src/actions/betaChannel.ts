'use server'

import { domainCall } from './domain-call'

/**
 * O beta por empresa, em Super Admin › Gerenciar contas (plano de
 * 02/12/2026). Ligado, todos os usuários da empresa entram pelo endereço do
 * beta e experimentam os novos recursos antes da publicação para todos;
 * desligado, voltam ao endereço de sempre.
 */

export interface BetaCompanyStatus {
  enabled: boolean
  since: string | null
  /** A API que respondeu é a do beta. */
  betaApi: boolean
  /** O beta está aberto, e a chave pode ser ligada. */
  betaOpen: boolean
}

/** Uma empresa no beta, na lista de `GET /admin/beta`. */
export interface BetaCompanyEntry {
  companyId: string
  name: string
  /** Desde quando a empresa está no beta (ISO). */
  since: string
}

export interface BetaCompanyList {
  betaApi: boolean
  betaOpen: boolean
  companies: BetaCompanyEntry[]
}

export async function fetchBetaCompanies() {
  return domainCall<BetaCompanyList>((api) => api.get('/admin/beta'))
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
