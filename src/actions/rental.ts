'use server'

// A locação do LITE em diante (área 14, 28/11/2026): os dias do período, o
// bem único e os dados do ponto. Rota /product/:id/rental-settings da API
// (recurso rental).

import { getItem, putItemNew } from '@/actions/_cruds'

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
