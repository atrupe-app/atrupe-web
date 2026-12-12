'use server'

import { domainCall } from './domain-call'

/**
 * O histórico do contrato de uma empresa (12/12/2026): o aceite do primeiro
 * contrato, a atualização para a versão em vigor e os outros aceites, na
 * conta do assinante e nos dados do cliente no Super Admin.
 */

/** Uma versão do contrato, com o número que as pessoas conhecem ("1.2"). */
export interface ContractVersionRef {
  id: string
  name: string
  version: number
  label: string
}

export interface ContractHistoryEntry {
  id: string
  /**
   * ACCEPTANCE: o registro jurídico do aceite. EARLY: o aceite gravado antes
   * dele (até 22/09/2026). UPDATE: o aceite de uma atualização sem contrato.
   */
  kind: 'ACCEPTANCE' | 'EARLY' | 'UPDATE'
  /** NEW_CONTRACT, REGULARIZATION, EVOLUTION, COMPLEMENTS, OWNERSHIP_TRANSFER, VERSION_UPDATE ou BETA_ENTRY */
  context: string | null
  at: string
  contract: ContractVersionRef | null
  acceptedBy: { name: string; email: string | null } | null
  /** A atualização aceita junto, pela caixa de aviso. */
  update: {
    id: string
    title: string
    version: string | null
    movesToNewVersion: boolean
  } | null
  ipAddress: string | null
  /** Só no Super Admin. */
  userAgent?: string | null
  termsSha256?: string | null
  contractor?: { type: string; name: string; document: string } | null
}

export interface ContractHistory {
  /** Do mais antigo ao mais novo. */
  entries: ContractHistoryEntry[]
  /** O primeiro contrato tem o aceite registrado. */
  initialRecorded: boolean
  /** A primeira assinatura paga da empresa neste sistema. */
  subscriptionSince: string | null
  /** A carga do sistema anterior concluída: a empresa é cliente antiga. */
  legacyImportAt: string | null
  /** A versão do contrato em vigor hoje. */
  current: ContractVersionRef | null
}

export interface ContractVersionText extends ContractVersionRef {
  html: string
}

/** O histórico da empresa da sessão. */
export async function fetchContractHistory() {
  return domainCall<ContractHistory>((api) => api.get('/contract/history'))
}

/** O histórico de uma empresa, detalhado, no Super Admin. */
export async function fetchCompanyContractHistory(companyId: string) {
  return domainCall<ContractHistory>((api) =>
    api.get(`/contract/companies/${encodeURIComponent(companyId)}/history`),
  )
}

/** O texto de uma versão do contrato, para ler o que foi aceito. */
export async function fetchContractVersion(id: string) {
  return domainCall<ContractVersionText>((api) =>
    api.get(`/contract/versions/${encodeURIComponent(id)}`),
  )
}
