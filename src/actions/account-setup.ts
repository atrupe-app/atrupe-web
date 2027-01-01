'use server'

// A configuração inicial da conta (31/12/2026): as gravações das rotas
// /account-setup da API. Todas as que mudam um passo devolvem o progresso
// inteiro. As leituras vão pelo getItem de _cruds (hooks/useAccountSetup).

import { createItemNew } from '@/actions/_cruds'
import type { PlanError } from '@/types/planError'
import type {
  SetupOption,
  SetupPriceMatch,
  SetupProgress,
  SetupStep,
} from '@/types/account-setup'

const BASE_ROUTE = '/account-setup'

type SetupResult<T> =
  | { success: true; data: T; message: '' }
  | {
      success: false
      data: null
      message: string
      status?: number
      planError?: PlanError
    }

async function send<T>(route: string, data: unknown): Promise<SetupResult<T>> {
  const res = await createItemNew({
    route: `${BASE_ROUTE}/${route}`,
    data: data as Record<string, unknown>,
  })
  if (!res.success) {
    return {
      success: false,
      data: null,
      message: res.message,
      status: res.status as number | undefined,
      planError: res.planError,
    }
  }
  return { success: true, data: res.data as T, message: '' }
}

// A conta de antes da conversa passa a ter o progresso
export const openAccountSetup = async () => send<SetupProgress>('open', {})

// "Pular por agora"; no passo da empresa, o "Ainda não tenho CNPJ" resolve
export const skipSetupStep = async (step: SetupStep, withoutCnpj?: boolean) =>
  send<SetupProgress>('skip', { step, ...(withoutCnpj ? { withoutCnpj } : {}) })

// O cartão sai do painel, e o anel, do botão
export const closeAccountSetup = async () => send<SetupProgress>('close', {})

// O texto livre marca as opções; não passa pela IA
export const readSetupBusiness = async (text: string) =>
  send<{ options: SetupOption[] }>('business/read', { text })

export const applySetupBusiness = async (data: {
  options: SetupOption[]
  sectors: { id: string; codes: string[] }[]
}) => send<SetupProgress>('business', data)

// Os preços falados, escritos ou da foto: conta uma mensagem do assistente
export const readSetupPrices = async (text: string) =>
  send<SetupPriceMatch>('prices/read', { text })

// As linhas da planilha, já com nome e preço em centavos; sem IA
export const readSetupSheet = async (rows: { name: string; price: number }[]) =>
  send<SetupPriceMatch>('prices/sheet', { rows })

export const applySetupPrices = async (
  items: { productId: string; price: number; quantity: number }[],
) => send<SetupProgress>('prices', { items })

// Troca a série padrão e apaga ou guarda o treino
export const goLive = async (training: 'keep' | 'delete') =>
  send<SetupProgress>('live', { training })
