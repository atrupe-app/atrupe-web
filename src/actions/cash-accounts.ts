'use server'

// Contas bancárias e caixa do dia (CX-0 a CX-5, Fase 7.1/7.2) pela API:
// /bank/account (tipo, padrão por forma, saldo inicial, saldo calculado,
// excluir × inativar) e /financial/cash-control (abrir, ajuste, fechar com a
// contagem, reabrir, aprovar, transferência em par). Valores em centavos,
// como a API nova; quem abriu, fechou e aprovou é o usuário da sessão.

// Types
import type {
  AccountMovements,
  CashDay,
  BankAccount,
  MethodRule,
  AccountKind,
  SettleMode,
} from '@/app/(app-sidebar)/financeiro/controle-de-caixa/types'

// Actions
import {
  getItem,
  createItemNew,
  deleteItemNew,
  updateItemNew,
} from '@/actions/_cruds'

type ApiResult = {
  success: boolean
  // O corpo de cada rota é tipado onde é lido
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data?: any
  message?: string
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = any

const ok = <T>(data: T) => ({ success: true, data, message: '' })
const fail = <T>(message: string | undefined, data: T) => ({
  success: false,
  data,
  message: message || 'Não foi possível concluir.',
})

// O logo do banco quando o cadastro não tem ícone
const iconByCode: Record<string, string> = {
  '000': 'company',
  '001': 'bancoDoBrasil',
  '033': 'bancoSantanderBrasil',
  '104': 'caixaEconomicaFederal',
  '237': 'bancoBradesco',
  '341': 'bancoItau',
  '260': 'nubank',
  '077': 'bancoInter',
  '336': 'c6Bank',
  '208': 'btgPactual',
  '748': 'bancoCooperativoSicredi',
  '756': 'bancoob',
  '655': 'bancoVotorantim',
  '212': 'bancoOriginal',
  '070': 'brbBancoDeBrasilia',
  '545': 'asaas',
  '197': 'stonePagamentos',
  '213': 'bcoArbi',
  '323': 'mercadoPago',
  '290': 'pagBank',
  '422': 'bancoSafra',
  '074': 'bancoSafra',
  '041': 'banrisul',
  '403': 'cora',
  '536': 'neon',
  '380': 'picPay',
  '079': 'picPay',
  '623': 'bancoPan',
  '133': 'cresol',
  '136': 'unicred',
  '004': 'bancoDoNordeste',
  // As outras empresas da mesma marca na lista do Banco Central: a conta no
  // Asaas costuma ser a 461 (instituição de pagamento), e só a 545 tinha logo
  '461': 'asaas',
  '796': 'asaas',
  '036': 'bancoBradesco',
  '122': 'bancoBradesco',
  '394': 'bancoBradesco',
  '063': 'bancoBradesco',
  '479': 'bancoItau',
  '352': 'bancoSantanderBrasil',
  '386': 'nubank',
  '140': 'nubank',
  '626': 'c6Bank',
  '413': 'bancoVotorantim',
  '016': 'bancoob',
  '672': 'stonePagamentos',
  '113': 'neon',
  '426': 'neon',
  '469': 'picPay',
  '555': 'bancoPan',
  '518': 'mercadoPago',
}

const toRule = (row: Raw): MethodRule => ({
  ruleId: row.id ?? undefined,
  methodId: row.paymentConditionId ?? row.paymentCondition?.id,
  methodName: row.paymentCondition?.name ?? '',
  acceptIncomes: !!row.acceptIncomes,
  incomeType: (row.incomeType ?? 'PAYSOFF') as SettleMode,
  acceptPayments: !!row.acceptPayments,
  paymentType: (row.paymentType ?? 'PAYSOFF') as SettleMode,
  isDefault: !!row.isDefault,
  // Só quando o servidor manda: ver o tipo
  ...(typeof row.autoCompensate === 'boolean'
    ? { autoCompensate: row.autoCompensate }
    : {}),
})

const toAccount = (row: Raw): BankAccount => ({
  id: row.id,
  name: row.name,
  kind: (row.kind ?? 'BANK') as AccountKind,
  // Na operadora de cartão, o nome dela (a conta fica no banco genérico)
  bankName:
    row.kind === 'CARD'
      ? (row.operator ?? (row.bank?.code === 'CARD' ? '' : row.bank?.name)) ||
        ''
      : (row.bank?.name ?? ''),
  bankCode: row.bank?.code ?? '',
  bankIcon: row.bank?.icon || iconByCode[row.bank?.code] || '',
  cashControl: !!row.cashControl,
  blindCount: !!row.blindCount,
  shortageTolerance: row.shortageTolerance ?? null,
  isActive: row.isActive ?? true,
  createdAt: row.createdAt ?? undefined,
  hasHistory: !!row.hasHistory,
  openingBalance: row.openingBalance ?? 0,
  openingDate: row.openingDate ?? '',
  balance: row.balance ?? 0,
  rules: (row.bankAccountCashControl ?? []).map(toRule),
  settlementAccountId: row.settlementAccountId ?? null,
  subCompanyId: row.subCompanyId ?? null,
  settlementAccountName: row.settlementAccount?.name ?? null,
  creditLimit: row.creditLimit ?? null,
})

/* ---------------------------------------------------------------------------
 * Contas
 * ------------------------------------------------------------------------- */

/** Ativas e inativas: a tela separa as duas. */
export const getBankAccounts = async () => {
  const res: ApiResult = await getItem({
    route: '/bank/account',
    params: { isActive: 'all', page: '1', limit: '100' },
  })
  if (!res.success) return fail(res.message, [] as BankAccount[])
  return ok<BankAccount[]>((res.data?.data ?? []).map(toAccount))
}

/** As formas da tabela de regras são as condições de pagamento reais. */
export type PaymentMethodOption = { id: string; name: string; method?: string }

export const getPaymentMethods = async () => {
  // A rota não aceita o filtro isActive (400, e a janela da conta ficava sem
  // nenhuma forma): as inativas saem aqui
  const res: ApiResult = await getItem({
    route: '/payment-condition',
    params: { page: '1', limit: '100' },
  })
  if (!res.success) return fail(res.message, [] as PaymentMethodOption[])
  const rows: Raw[] = res.data?.data ?? res.data ?? []
  return ok(
    rows
      .filter((row) => row.isActive !== false)
      .map(
        (row): PaymentMethodOption => ({
          id: row.id as string,
          name: row.name as string,
          // O meio de pagamento da forma (Dinheiro, Pix, Cartão de Crédito…):
          // é por ele que a conta nova já vem configurada
          method: (row.paymentMethod?.name as string | undefined) ?? '',
        }),
      ),
  )
}

/** O id do banco pelo código que o diálogo escolhe. */
const bankIdOf = async (code: string) => {
  const res: ApiResult = await getItem({ route: '/bank' })
  const banks: Raw[] = res.data?.data ?? res.data ?? []
  return banks.find((bank) => bank.code === code)?.id as string | undefined
}

export const saveBankAccount = async (
  input: Omit<
    BankAccount,
    'id' | 'balance' | 'hasHistory' | 'isActive' | 'bankIcon'
  > & {
    id?: string
  },
) => {
  // A gaveta é sempre do "banco" da empresa (código 000). A operadora de
  // cartão não escolhe banco: a API a põe no banco genérico e guarda o nome
  // dela, o do campo "Operadora" (revisão de 23/10/2026)
  const card = input.kind === 'CARD'
  const bankId = card
    ? undefined
    : await bankIdOf(input.kind === 'CASH' ? '000' : input.bankCode)
  if (!card && !bankId) return fail('Escolha o banco da conta', null)
  const data = {
    name: input.name,
    ...(bankId ? { bankId } : {}),
    ...(card
      ? {
          operator: input.bankName.trim() || null,
          settlementAccountId: input.settlementAccountId ?? null,
        }
      : {}),
    // O cartão de crédito (CX-7): a conta que paga a fatura e o limite
    ...(input.kind === 'CREDIT'
      ? {
          settlementAccountId: input.settlementAccountId ?? null,
          creditLimit: input.creditLimit ?? null,
        }
      : {}),
    kind: input.kind,
    // A empresa (CNPJ) da conta bancária (LL-1); vazia, a principal
    subCompanyId: input.subCompanyId || null,
    cashControl: input.cashControl,
    blindCount: input.blindCount,
    shortageTolerance: input.shortageTolerance,
    openingBalance: input.openingBalance,
    ...(input.openingDate ? { openingDate: input.openingDate } : {}),
    bankAccountCashControl: input.rules.map((rule) => ({
      ...(rule.ruleId ? { id: rule.ruleId } : {}),
      paymentConditionId: rule.methodId,
      acceptIncomes: rule.acceptIncomes,
      incomeType: rule.incomeType,
      acceptPayments: rule.acceptPayments,
      paymentType: rule.paymentType,
      isDefault: rule.isDefault,
      // Só existe na regra que provisiona o recebimento, em caixa ou banco;
      // o servidor desliga nas outras. Sem valor, não vai: o servidor que
      // ainda não conhece o campo recusaria a conta inteira
      ...(rule.autoCompensate === undefined
        ? {}
        : {
            autoCompensate:
              rule.autoCompensate &&
              rule.acceptIncomes &&
              rule.incomeType === 'PROVISION',
          }),
    })),
  }
  const res: ApiResult = input.id
    ? await updateItemNew({ route: `/bank/account/${input.id}`, data })
    : await createItemNew({ route: '/bank/account', data })
  return res.success ? ok(null) : fail(res.message, null)
}

// "Excluir" é um botão só; o servidor decide (CX-2)
export const removeBankAccount = async (id: string) => {
  const res: ApiResult = await deleteItemNew({ route: `/bank/account/${id}` })
  if (!res.success) return fail(res.message, null)
  return ok<{ removed: 'DELETED' | 'INACTIVATED' }>(res.data)
}

export const reactivateBankAccount = async (id: string) => {
  const res: ApiResult = await updateItemNew({
    route: `/bank/account/${id}/toggle-status`,
    data: { active: true },
  })
  return res.success ? ok(null) : fail(res.message, null)
}

/* ---------------------------------------------------------------------------
 * Caixa do dia
 * ------------------------------------------------------------------------- */

// `date` (AAAA-MM-DD): só os caixas daquele dia, para consultar um
// fechamento antigo fora dos 100 mais recentes (Lista Lite 19/11, item 15)
export const getCashControl = async (date?: string) => {
  const [accountsRes, cashRes] = await Promise.all([
    getBankAccounts(),
    getItem({
      route: '/financial/cash-control',
      params: { page: '1', limit: '100', ...(date ? { date } : {}) },
    }) as Promise<ApiResult>,
  ])
  const empty = {
    accounts: [] as BankAccount[],
    days: [] as CashDay[],
    today: '',
    workdayEnd: '18:00',
  }
  if (!cashRes.success) return fail(cashRes.message, empty)
  return ok({
    accounts: accountsRes.data.filter((account) => account.isActive),
    days: (cashRes.data?.days ?? []) as CashDay[],
    today: (cashRes.data?.today ?? '') as string,
    // O fim do expediente, para o aviso antes do bloqueio (CX-3)
    workdayEnd: (cashRes.data?.workdayEnd ?? '18:00') as string,
  })
}

export const openCashDay = async (accountId: string, date: string) => {
  const res: ApiResult = await createItemNew({
    route: '/financial/cash-control',
    data: { bankAccountId: accountId, date },
  })
  return res.success ? ok(null) : fail(res.message, null)
}

export const addAdjustment = async (
  dayId: string,
  amount: number,
  reason: string,
  natureId: string,
  categoryId: string,
) => {
  const res: ApiResult = await createItemNew({
    route: `/financial/cash-control/${dayId}/adjustment`,
    data: { amount, reason, natureId, categoryId },
  })
  return res.success ? ok(null) : fail(res.message, null)
}

// Transferência é um par (CX-2): sai de uma, entra na outra, ligadas
export const transferBetweenAccounts = async (values: {
  fromId: string
  toId: string
  method: string
  amount: number
  date: string
  // A taxa na liquidação da operadora de cartão (FC-10), em centavos
  fee?: number
}) => {
  const res: ApiResult = await createItemNew({
    route: '/financial/cash-control/transfer',
    data: values,
  })
  return res.success ? ok(null) : fail(res.message, null)
}

// Os lançamentos de uma conta num período (30/12/2026): onde a conta sem
// controle de caixa mostra o que entrou e saiu, e onde a transferência entre
// contas pode ser estornada
export const getAccountMovements = async (
  accountId: string,
  from: string,
  to: string,
) => {
  const res: ApiResult = await getItem({
    route: `/financial/cash-control/account/${accountId}/movements`,
    params: { from, to },
  })
  if (!res.success) return fail(res.message, null as AccountMovements | null)
  return ok(res.data as AccountMovements)
}

// Estornar a transferência entre contas (30/12/2026): só o administrador,
// com o motivo. Nada é apagado: entram os dois lançamentos inversos, no caixa
// de hoje
export const reverseTransfer = async (movementId: string, reason: string) => {
  const res: ApiResult = await createItemNew({
    route: `/financial/cash-control/transfer/${movementId}/reverse`,
    data: { reason },
  })
  return res.success ? ok(null) : fail(res.message, null)
}

// Fechamento de acordo com o tipo da conta (CX-3)
export const closeCashDay = async (
  dayId: string,
  informed: number,
  note: string,
) => {
  const res: ApiResult = await createItemNew({
    route: `/financial/cash-control/${dayId}/close`,
    data: { informed, ...(note.trim() ? { note } : {}) },
  })
  if (!res.success) return fail(res.message, null)
  return ok<{ difference: number }>({ difference: res.data?.difference ?? 0 })
}

// Reabrir exige justificativa e anula a conferência daquele dia (ALT-7)
export const reopenCashDay = async (dayId: string, reason: string) => {
  const res: ApiResult = await createItemNew({
    route: `/financial/cash-control/${dayId}/reopen`,
    data: { reason },
  })
  return res.success ? ok(null) : fail(res.message, null)
}

// O caixa principal aprova o que recebe da frente de caixa (4.2)
export const approveMovement = async (dayId: string, movementId: string) => {
  const res: ApiResult = await createItemNew({
    route: `/financial/cash-control/${dayId}/movement/${movementId}/approve`,
  })
  return res.success ? ok(null) : fail(res.message, null)
}
