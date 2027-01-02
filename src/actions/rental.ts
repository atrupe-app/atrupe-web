'use server'

// A locação do LITE em diante (área 14, 28/11/2026): os dias do período, o
// bem único e os dados do ponto. Rota /product/:id/rental-settings da API
// (recurso rental).

import {
  createItemNew,
  deleteItemNew,
  getItem,
  putItemNew,
} from '@/actions/_cruds'

export type RentalSpot = {
  address: string
  face: string
  lit: boolean
  artSize: string
}

export type RentalSettings = {
  isRental: boolean
  // Os dias do período do produto sem variação
  days: number | null
  // Bem único: não aluga o mesmo período duas vezes
  single: boolean
  spot: RentalSpot | null
  // O patrimônio que o produto aluga (PRO): de onde vem o custo do painel
  asset?: { id: string; name: string } | null
  // Cada variação é um período, com os seus dias
  variations: { id: string; name: string; days: number | null }[]
}

export type SaveRentalSettings = {
  days?: number | null
  single?: boolean
  spot?: RentalSpot | null
  assetId?: string | null
  variations?: { id: string; days: number | null }[]
}

// As variações sempre como lista: um corpo de outro formato não derruba o
// cadastro do produto
const settingsOf = (data: unknown): RentalSettings | null => {
  if (!data || typeof data !== 'object') return null
  const settings = data as RentalSettings
  return {
    ...settings,
    variations: Array.isArray(settings.variations) ? settings.variations : [],
  }
}

export const getRentalSettings = async (productId: string) => {
  const res = await getItem({ route: `/product/${productId}/rental-settings` })
  return {
    success: res.success,
    data: res.success ? settingsOf(res.data) : null,
    message: res.message,
  }
}

export const saveRentalSettings = async (
  productId: string,
  data: SaveRentalSettings,
) => {
  const res = await putItemNew({
    route: `/product/${productId}/rental-settings`,
    data,
  })
  return {
    success: res.success,
    data: res.success ? settingsOf(res.data) : null,
    message: res.message,
  }
}

// O que já segura o bem: a reserva do Aguardando vale até a proposta vencer
export type RentalReservation = {
  id: string
  quotationId: string
  quotationNumber: number | null
  client: string | null
  period: string | null
  quantity: number
  start: string
  end: string
  confirmed: boolean
  validUntil: string | null
}

export type RentalAvailability = {
  isRental: boolean
  days: number
  start: string | null
  end: string | null
  single: boolean
  spot: RentalSpot | null
  // Só o bem único trava: as reservas que cruzam o período pedido
  conflicts: RentalReservation[]
  reservations: RentalReservation[]
}

// A locação gravada no item do orçamento
export type RentalItem = {
  start: string | null
  end: string | null
  days: number | null
  single: boolean
  spot: RentalSpot | null
}

export const getRentalAvailability = async (
  productId: string,
  body: {
    start?: string | null
    variationId?: string | null
    itemId?: string | null
  },
) => {
  const res = await createItemNew({
    route: `/product/${productId}/rental-availability`,
    data: body,
  })
  const raw = res.success ? (res.data as RentalAvailability | null) : null
  return {
    success: res.success,
    // As listas sempre como lista: um corpo de outro formato não derruba o
    // painel do período
    data:
      raw && typeof raw === 'object'
        ? {
            ...raw,
            conflicts: Array.isArray(raw.conflicts) ? raw.conflicts : [],
            reservations: Array.isArray(raw.reservations)
              ? raw.reservations
              : [],
          }
        : null,
    message: res.message,
  }
}

// Os modelos do contrato de locação (LC-15): as cláusulas da empresa
export type ContractClause = { title: string; text: string }
export type ContractModel = {
  id: string
  name: string
  clauses: ContractClause[]
}

const modelsOf = (res: {
  success: boolean
  data?: { data?: ContractModel[] } | null
  message?: string
}) => ({
  success: res.success,
  // Só a lista: um corpo de outro formato não derruba a tela
  data:
    res.success && Array.isArray(res.data?.data)
      ? (res.data?.data as ContractModel[])
      : [],
  message: res.message ?? '',
})

export const getContractModels = async () =>
  modelsOf(await getItem({ route: '/rental/contract-model' }))

export const createContractModel = async (data: {
  name: string
  clauses: ContractClause[]
}) => modelsOf(await createItemNew({ route: '/rental/contract-model', data }))

export const saveContractModel = async (
  id: string,
  data: { name?: string; clauses?: ContractClause[] },
) => modelsOf(await putItemNew({ route: `/rental/contract-model/${id}`, data }))

export const deleteContractModel = async (id: string) =>
  modelsOf(await deleteItemNew({ route: `/rental/contract-model/${id}` }))

// As locações em andamento: as vendas aprovadas que ainda não terminaram
export type OngoingRental = {
  id: string
  name: string
  period: string | null
  quantity: number
  client: string | null
  seller: string | null
  quotationId: string
  quotationNumber: number | null
  orderId: string | null
  start: string
  end: string
  days: number | null
  // Dias que faltam, contando hoje
  daysLeft: number
  started: boolean
  // Já começou e vence em até 15 dias
  expiring: boolean
}

export const getOngoingRentals = async () => {
  const res = await getItem({ route: '/rental/ongoing' })
  return {
    success: res.success,
    data:
      res.success && Array.isArray(res.data?.data)
        ? (res.data.data as OngoingRental[])
        : [],
    message: res.message,
  }
}

// Os patrimônios ativos para ligar ao produto de locação (PRO), só o nome
export const getRentalAssets = async () => {
  const res = await getItem({ route: '/rental/assets' })
  return res.success && Array.isArray(res.data?.data)
    ? (res.data.data as { id: string; name: string }[])
    : []
}

// O resultado da locação por painel (PRO): recebido, custo e o que sobrou
export type RentalResultRow = {
  id: string
  name: string
  occupiedDays: number
  // A ocupação de referência do patrimônio no período; nula quando a média
  // mensal dele não está em dias
  referenceDays: number | null
  received: number
  cost: number
  result: number
  costs: { id: string; name: string; monthly: number; value: number }[]
  receipts: {
    id: string
    quotationId: string
    quotationNumber: number | null
    client: string | null
    start: string | null
    end: string | null
    received: number
  }[]
}

export type RentalResults = {
  days: number
  rows: RentalResultRow[]
  total: { received: number; cost: number; result: number }
  unlinked: { id: string; name: string }[]
}

export const getRentalResults = async (filters: {
  startDate?: string
  endDate?: string
}) => {
  const query = new URLSearchParams(
    Object.entries(filters).filter((entry): entry is [string, string] =>
      Boolean(entry[1]),
    ),
  )
  const res = await getItem({ route: `/report/rental-results?${query}` })
  return {
    success: res.success,
    data:
      res.success && Array.isArray(res.data?.rows)
        ? (res.data as RentalResults)
        : null,
    message: res.message,
  }
}
