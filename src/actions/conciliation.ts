'use server'

// A conciliação com o extrato em OFX (CX-6, LITE) pela API
// /financial/conciliation. Valores em centavos, com sinal: positivo entrou
// na conta.

// Actions
import { getItem, createItemNew } from '@/actions/_cruds'

type ApiResult = {
  success: boolean
  // O corpo de cada rota é tipado onde é lido
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data?: any
  message?: string
}

export type StatementLineStatus =
  | 'MATCHED'
  | 'SUGGESTED'
  | 'UNMATCHED'
  | 'CREATED'
  | 'IGNORED'

export type StatementLine = {
  id: string
  date: string
  amount: number
  memo: string
  status: StatementLineStatus
  transactionId: string | null
  receivableInstallmentId: string | null
  payableInstallmentId: string | null
  matchedWith: string | null
  matchedBy: string | null
  // Reconhecida pelo histórico (MEMORY) ou pelo nome do extrato (NAME)
  // AUTO: reconhecida pelo valor e pela data (par único, até 3 dias úteis),
  // à espera da confirmação para a baixa
  reason?: 'AUTO' | 'MEMORY' | 'NAME' | null
}

export type SystemEntry = {
  kind: 'transaction' | 'receivable' | 'payable'
  id: string
  day: string
  amount: number
  description: string
}

export type ConciliationView = {
  account: { id: string; name: string; kind: string }
  from: string
  to: string
  lines: StatementLine[]
  systemOnly: SystemEntry[]
}

const ok = <T>(data: T) => ({ success: true, data, message: '' })
const fail = <T>(message: string | undefined, data: T) => ({
  success: false,
  data,
  message: message || 'Não foi possível concluir.',
})

export const getConciliation = async (params: {
  bankAccountId: string
  from?: string
  to?: string
}) => {
  const res: ApiResult = await getItem({
    route: '/financial/conciliation',
    params: Object.fromEntries(
      Object.entries(params).filter(([, value]) => !!value),
    ) as Record<string, string>,
  })
  if (!res.success) return fail(res.message, null as ConciliationView | null)
  return ok<ConciliationView>(res.data)
}

// O arquivo OFX que o banco exporta: as linhas já importadas ficam de fora
export const importStatement = async (formData: FormData) => {
  const res: ApiResult = await createItemNew({
    route: '/financial/conciliation/import',
    data: formData,
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  if (!res.success) return fail(res.message, null)
  return ok<{
    imported: number
    duplicates: number
    matched: number
    suggested: number
    unmatched: number
  }>(res.data)
}

const lineAction = async (
  id: string,
  action:
    | 'confirm'
    | 'unmatch'
    | 'ignore'
    | 'match'
    | 'create'
    | 'liquidate'
    | 'transfer'
    | 'settle',
  data?: unknown,
) => {
  const res: ApiResult = await createItemNew({
    route: `/financial/conciliation/line/${id}/${action}`,
    data,
  })
  return res.success ? ok(res.data) : fail(res.message, null)
}

export const confirmLine = async (id: string) => lineAction(id, 'confirm')
// Confirma de uma vez as sugestões que estão na tela (AC-3)
export const confirmAllLines = async (
  bankAccountId: string,
  lineIds: string[],
) => {
  if (!lineIds.length) {
    return fail(
      'Nenhuma sugestão na tela',
      null as { confirmed: number } | null,
    )
  }
  const res: ApiResult = await createItemNew({
    route: '/financial/conciliation/confirm-all',
    data: { bankAccountId, lineIds: lineIds.slice(0, 500) },
  })
  if (!res.success) {
    return fail(res.message, null as { confirmed: number } | null)
  }
  const failed = Array.isArray(res.data?.failed) ? res.data.failed.length : 0
  return {
    success: true,
    data: { confirmed: res.data?.confirmed as number },
    message: failed
      ? `${res.data?.confirmed} confirmadas; ${failed} ficaram como sugestão`
      : `${res.data?.confirmed} sugestões confirmadas`,
  }
}
export const unmatchLine = async (id: string) => lineAction(id, 'unmatch')
export const ignoreLine = async (id: string) => lineAction(id, 'ignore')
export const matchLine = async (id: string, targetId: string) =>
  lineAction(id, 'match', { targetId })
// A linha só no extrato vira lançamento, com o plano de contas (CX-6.6)
export const createFromLine = async (
  id: string,
  values: { natureId: string; categoryId: string; description?: string },
) => lineAction(id, 'create', values)
// O depósito da operadora liquida o cartão; a diferença é a taxa (CX-6.7)
export const liquidateCard = async (
  id: string,
  values: { cardAccountId: string; gross: number },
) => lineAction(id, 'liquidate', values)

/** A linha que é dinheiro entre as contas da empresa (11/12/2026). */
export const transferLine = async (id: string, values: { accountId: string }) =>
  lineAction(id, 'transfer', values)

/** Uma conta em aberto do fluxo para a linha que sobrou (11/12/2026). */
export type OpenInstallment = {
  kind: 'payable' | 'receivable'
  id: string
  description: string
  party: string | null
  installment: string
  dueDate: string
  /** Centavos, sem sinal */
  amount: number
  /** O extrato menos a conta: positivo, pagou ou recebeu a mais */
  difference: number
}

export const getOpenInstallments = async (id: string, search?: string) => {
  const res: ApiResult = await getItem({
    route: `/financial/conciliation/line/${id}/open`,
    params: search?.trim() ? { search: search.trim() } : {},
  })
  if (!res.success) {
    return fail(res.message, null as { items: OpenInstallment[] } | null)
  }
  return ok<{ kind: 'payable' | 'receivable'; items: OpenInstallment[] }>(
    res.data,
  )
}

/** Baixa a conta em aberto com o valor do extrato; a diferença vai à parte. */
export const settleLine = async (
  id: string,
  values: {
    kind: 'payable' | 'receivable'
    installmentId: string
    differenceNatureId?: string
    differenceCategoryId?: string
  },
) => lineAction(id, 'settle', values)
