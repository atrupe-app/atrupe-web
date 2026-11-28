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
  monthly: boolean
  confirmed: boolean
  validUntil: string | null
}

export type RentalAvailability = {
  isRental: boolean
  days: number
  start: string | null
  end: string | null
  single: boolean
  monthlyAllowed: boolean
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
  monthly: boolean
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

// A cobrança mensal da locação longa (LC-12): valores em centavos
export type RentalPlan = {
  // O que não é locação mensal: vai na entrada
  downPayment: number
  installments: {
    itemId: string
    name: string
    number: number
    of: number
    from: string
    to: string
    dueDate: string
    amount: number
  }[]
  total: number
}

export const getRentalPlan = async (quotationId: string) => {
  const res = await getItem({ route: `/rental/quotation/${quotationId}/plan` })
  return {
    success: res.success,
    data: res.success ? ((res.data?.plan ?? null) as RentalPlan | null) : null,
    message: res.message,
  }
}

// Grava a entrada e as parcelas mensais na condição de pagamento do orçamento
export const applyRentalPlan = async (quotationId: string) => {
  const res = await createItemNew({
    route: `/rental/quotation/${quotationId}/plan`,
    data: {},
  })
  return {
    success: res.success,
    data: res.success ? ((res.data?.plan ?? null) as RentalPlan | null) : null,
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
