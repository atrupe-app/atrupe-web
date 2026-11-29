'use server'

// A gráfica offset no PRO (área 8 §3.11.1 e §3.11.2): a máquina offset do
// patrimônio (OF-7) e o plano do trabalho (OF-1 a OF-6). Medidas em mm,
// valores em centavos.

import {
  createItemNew,
  deleteItemNew,
  getItem,
  putItemNew,
} from '@/actions/_cruds'

export type OffsetMachineConfig = {
  maxWidth: number
  maxHeight: number
  minWidth: number
  minHeight: number
  gripperMm: number
  towers: number
  workAndTurn: boolean
  makereadySheetsPerPlate: number
  setupMinutesPerPlate: number
  sheetsPerHour: number
  plateCents: number
  engravingCents: number
  hourCents: number
}

export type OffsetMachineRow = {
  id: string
  name: string
  // O custo-hora da Base de custos, quando o bem tem configuração produtiva:
  // é ele que o cálculo usa
  costBaseHourCents?: number | null
  offset: OffsetMachineConfig | null
}

export type OffsetResult = {
  machineId: string
  machineName: string
  sheet: { short: number; long: number; perFullSheet: number; cut: string }
  piecesPerSheet: number
  workAndTurn: boolean
  plates: number
  passesPerSheet: number
  runSheets: number
  makereadySheets: number
  machineSheets: number
  fullSheets: number
  setupMinutes: number
  runMinutes: number
  // Sem a permissão de valores, a API não manda os custos
  costs?: {
    paperCents?: number
    platesCents?: number
    setupCents?: number
    runCents?: number
    totalCents?: number
  }
  // O custo com o markup de referência da Precificação
  suggestedCents?: number
}

export type OffsetPlan = {
  bleedMm: number
  paper: string | null
  viable: OffsetResult[]
  unfit: { id: string; name: string }[]
  warnings: string[]
  // O papel sem custo no cadastro: o preço sugerido não inclui o papel
  paperCostMissing?: boolean
}

const rows = (res: {
  success: boolean
  data?: { data?: OffsetMachineRow[] } | null
  message?: string
}) => ({
  success: res.success,
  // Só a lista: um corpo de outro formato não derruba o cartão
  data:
    res.success && Array.isArray(res.data?.data)
      ? (res.data?.data as OffsetMachineRow[])
      : [],
  message: res.message ?? '',
})

export const getOffsetMachines = async () =>
  rows(await getItem({ route: '/offset/machines' }))

export const saveOffsetMachine = async (
  assetId: string,
  data: OffsetMachineConfig,
) => rows(await putItemNew({ route: `/offset/machines/${assetId}`, data }))

export const clearOffsetMachine = async (assetId: string) =>
  rows(await deleteItemNew({ route: `/offset/machines/${assetId}` }))

export const getOffsetPlan = async (
  productId: string,
  body: {
    variationId?: string | null
    width?: number
    height?: number
    quantity: number
    frontColors: number
    backColors: number
    bleedMm?: number | null
    workAndTurn?: 'AUTO' | 'NO'
  },
) => {
  const res = await createItemNew({
    route: `/product/${productId}/offset-plan`,
    data: body,
  })
  const raw = res.success ? (res.data as OffsetPlan | null) : null
  return {
    success: res.success,
    // As listas sempre como lista: um corpo de outro formato não derruba o
    // painel do item
    data:
      raw && typeof raw === 'object'
        ? {
            ...raw,
            viable: Array.isArray(raw.viable) ? raw.viable : [],
            unfit: Array.isArray(raw.unfit) ? raw.unfit : [],
            warnings: Array.isArray(raw.warnings) ? raw.warnings : [],
          }
        : null,
    message: (res.message as string) ?? '',
  }
}
