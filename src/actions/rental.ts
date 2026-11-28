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
  // Cada variação é um período, com os seus dias
  variations: { id: string; name: string; days: number | null }[]
}

export type SaveRentalSettings = {
  days?: number | null
  single?: boolean
  spot?: RentalSpot | null
  variations?: { id: string; days: number | null }[]
}

export const getRentalSettings = async (productId: string) => {
  const res = await getItem({ route: `/product/${productId}/rental-settings` })
  return {
    success: res.success,
    data: res.success ? (res.data as RentalSettings) : null,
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
    data: res.success ? (res.data as RentalSettings) : null,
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
  return {
    success: res.success,
    data: res.success ? (res.data as RentalAvailability) : null,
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
  data: res.success ? (res.data?.data ?? []) : [],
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
    data: res.success ? ((res.data?.data ?? []) as OngoingRental[]) : [],
    message: res.message,
  }
}
