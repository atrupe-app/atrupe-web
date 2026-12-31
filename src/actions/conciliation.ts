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
  // A categoria que a empresa já deu ao mesmo texto (CX-7): a linha que
  // sobrou já vem com ela
  suggestedCategory?: {
    natureId: string
    categoryId: string
    name: string
    // Sugerida pelo nome da loja (CX-7.9), ainda sem a empresa ter usado
    guessed?: boolean
  } | null
  // A outra conta da transferência: a que a empresa já usou com o mesmo
  // texto, ou a conta que paga a fatura, na linha de pagamento do cartão
  suggestedTransfer?: { accountId: string; name: string } | null
}

/** A fatura do cartão de crédito importada (CX-7): o que o banco imprime. */
export type CardInvoiceSummary = {
  id?: string
  closingDate: string
  dueDate: string
  nextClosingDate: string | null
  previousBalance: number
  payments: number
  charges: number
  total: number
  minimumPayment: number | null
  // Quantas linhas a fatura tem e quantas ainda pedem uma decisão: sem
  // nenhuma em aberto, a fatura está conferida (25/12/2026)
  lineCount?: number
  openCount?: number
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
  // Só no cartão de crédito (CX-7)
  credit?: {
    payingAccount: { id: string; name: string } | null
    creditLimit: number | null
    // O que a empresa deve no cartão hoje, em centavos
    debt?: number
    // A fatura na tela; nula com um período escolhido
    shownInvoiceId?: string | null
    // As compras na tela por categoria, em centavos, da maior à menor; nome
    // nulo = sem categoria
    byCategory?: { id: string | null; name: string | null; value: number }[]
    invoices: CardInvoiceSummary[]
  } | null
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
  // No cartão de crédito: a fatura a mostrar (a última, sem ela)
  invoiceId?: string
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

// O arquivo OFX que o banco exporta, ou o PDF da fatura do cartão de crédito
// (CX-7): as linhas já importadas ficam de fora. A senha do PDF só abre o
// arquivo; o servidor não a guarda
export const importStatement = async (formData: FormData) => {
  const res: ApiResult & { errorCode?: string } = await createItemNew({
    route: '/financial/conciliation/import',
    data: formData,
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  if (!res.success) {
    return {
      ...fail(res.message, null),
      // PDF_PASSWORD: a fatura tem senha; PDF_PASSWORD_WRONG: não conferiu
      errorCode: res.errorCode,
    }
  }
  return {
    ...ok<{
      imported: number
      duplicates: number
      matched: number
      suggested: number
      unmatched: number
      openingSet?: boolean
      invoice?: CardInvoiceSummary
    }>(res.data),
    errorCode: undefined,
  }
}

// Lança de uma vez as linhas que já têm a categoria ou a transferência
// lembrada (CX-7)
export const createSuggestedLines = async (
  bankAccountId: string,
  lineIds: string[],
) => {
  if (!lineIds.length) {
    return fail(
      'Nenhuma linha lembrada na tela',
      null as { created: number } | null,
    )
  }
  const res: ApiResult = await createItemNew({
    route: '/financial/conciliation/create-suggested',
    data: { bankAccountId, lineIds: lineIds.slice(0, 500) },
  })
  if (!res.success) {
    return fail(res.message, null as { created: number } | null)
  }
  const failed = Array.isArray(res.data?.failed) ? res.data.failed.length : 0
  // As lançadas com a categoria e as que viraram transferência
  const done =
    Number(res.data?.created ?? 0) + Number(res.data?.transferred ?? 0)
  return {
    success: true,
    data: { created: done },
    message: failed
      ? `${done} lançadas; ${failed} ficaram para lançar à mão`
      : `${done} linhas lançadas`,
  }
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

/** A natureza e a categoria que a empresa já tem para uma diferença. */
export type DifferenceSuggestion = {
  label: string
  natureId: string
  categoryId: string
  nature: string
  category: string
}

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
  /** O que é a diferença (juros ou desconto), identificado pelo servidor */
  differenceLabel?: string | null
  /** A natureza e a categoria que a empresa já tem para essa diferença */
  differenceSuggestion?: DifferenceSuggestion | null
}

/**
 * As contas em aberto para a linha. Com mais de uma conta marcada (31/12/2026),
 * a diferença é a da soma: por isso a sugestão e o nome da diferença também
 * vêm soltos, para o que sobrou (`more`) e para o que faltou (`less`).
 */
export type OpenInstallmentsResult = {
  kind: 'payable' | 'receivable'
  lineAmount?: number
  items: OpenInstallment[]
  suggestions?: {
    more: DifferenceSuggestion | null
    less: DifferenceSuggestion | null
  }
  labels?: { more: string | null; less: string | null }
}

export const getOpenInstallments = async (id: string, search?: string) => {
  const res: ApiResult = await getItem({
    route: `/financial/conciliation/line/${id}/open`,
    params: search?.trim() ? { search: search.trim() } : {},
  })
  if (!res.success) {
    return fail(res.message, null as OpenInstallmentsResult | null)
  }
  return ok<OpenInstallmentsResult>(res.data)
}

/**
 * Baixa a conta em aberto com o valor do extrato; a diferença vai à parte.
 * `extraInstallmentIds`: as outras contas que o mesmo lançamento paga.
 * `owing`: ficou devendo, e o que falta continua em aberto.
 */
export const settleLine = async (
  id: string,
  values: {
    kind: 'payable' | 'receivable'
    installmentId: string
    differenceNatureId?: string
    differenceCategoryId?: string
    extraInstallmentIds?: string[]
    owing?: boolean
  },
) => lineAction(id, 'settle', values)
