'use server'

// As linhas acrescentadas dentro do item do orçamento (ORC-5): as rotas
// /sale/quotation/:id/item/:itemId/line da API (contrato, módulo 2). A tela
// mede em metros; a API, em milímetros. Sem a permissão de valores, o preço
// não vem (ORC-7) e o terceirizado grava o preço sugerido.

// Actions
import { createItemNew, deleteItemNew, updateItemNew } from '@/actions/_cruds'

type Measure = { quantity: number; width: number; height: number }

// A opção escolhida numa linha "Escolha de um" do processo (a chapa)
export type LineChoice = { lineId: string; optionId: string }

export type ItemLineInput =
  | {
      kind: 'PROCESS'
      processId: string
      followsBase: boolean
      measure?: Measure
      fields?: { fieldId: string; value: number }[]
      choices?: LineChoice[]
      // A linha em edição: mantém o que a tela não mandou
      replaces?: string
    }
  | {
      kind: 'PART'
      productId: string
      // A variação do produto acrescentado (o acabamento do LITE)
      variationId?: string
      followsBase?: boolean
      measure?: Measure
      // O campo do valor fechado por faixa (folhas por apostila)
      extra?: number
      // O que o vendedor escolheu nas listas do processo do complemento
      choices?: LineChoice[]
      // A linha em edição: mantém o que a tela não mandou
      replaces?: string
    }
  | {
      kind: 'LOOSE'
      description: string
      // O fornecedor do cadastro: vai na conta a pagar da aprovação
      supplierId?: string
      supplier?: string
      cost: number
      price?: number
    }

export type LinePreview = {
  price?: number
  tags: string[]
  followsBaseDefault: boolean | null
  instructions: { stage: string; text: string }[]
  suggestedPrice?: number | null
  markup?: number | null
  // Como o preço do produto acrescentado se formou: a faixa de quantidade
  // que valeu e o mínimo cobrado. O preço por unidade só vem com valores
  detail?: {
    unitKind: string
    unitPrice?: number
    tierFrom: number | null
    minimum: number | null
  } | null
  // As listas "Escolha de um" do processo, com a opção que valeu na conta
  choices?: {
    lineId: string
    name: string
    selectedId: string
    // A marca e a cor do material: o vendedor escolhe sempre
    required?: boolean
    options: { id: string; name: string; brand?: string; color?: string }[]
  }[]
}

export type LineItemTotals = { id: string; linesTotal?: number; total?: number }

type Result<T> = { success: boolean; data: T; message: string }

const toMm = (meters: number) => Math.round(meters * 1000)

const bodyOf = (line: ItemLineInput) =>
  line.kind !== 'LOOSE' && line.measure
    ? {
        ...line,
        measure: {
          quantity: line.measure.quantity,
          width: toMm(line.measure.width),
          height: toMm(line.measure.height),
        },
      }
    : line

const routeOf = (quotationId: string, itemId: string) =>
  `/sale/quotation/${quotationId}/item/${itemId}/line`

export const previewItemLine = async ({
  quotationId,
  itemId,
  line,
}: {
  quotationId: string
  itemId: string
  line: ItemLineInput
}): Promise<Result<LinePreview | null>> => {
  const res = await createItemNew({
    route: `${routeOf(quotationId, itemId)}/preview`,
    data: bodyOf(line),
  })
  return res.success
    ? { success: true, data: res.data as LinePreview, message: '' }
    : { success: false, data: null, message: res.message || '' }
}

export const addItemLine = async ({
  quotationId,
  itemId,
  line,
}: {
  quotationId: string
  itemId: string
  line: ItemLineInput
}): Promise<Result<{ item: LineItemTotals } | null>> => {
  const res = await createItemNew({
    route: routeOf(quotationId, itemId),
    data: bodyOf(line),
  })
  return res.success
    ? {
        success: true,
        data: res.data as { item: LineItemTotals },
        message: '',
      }
    : {
        success: false,
        data: null,
        message: res.message || 'Não foi possível acrescentar.',
      }
}

// A medida, a quantidade ou o material de uma linha já lançada: a linha é
// refeita no lugar dela (Maicol, 02/01/2027)
export const updateItemLine = async ({
  quotationId,
  itemId,
  lineId,
  line,
}: {
  quotationId: string
  itemId: string
  lineId: string
  line: ItemLineInput
}): Promise<Result<null>> => {
  const res = await updateItemNew({
    route: `${routeOf(quotationId, itemId)}/${lineId}`,
    data: bodyOf(line),
  })
  return {
    success: !!res.success,
    data: null,
    message: res.success ? '' : res.message || 'Não foi possível salvar.',
  }
}

export const removeItemLine = async ({
  quotationId,
  itemId,
  lineId,
}: {
  quotationId: string
  itemId: string
  lineId: string
}): Promise<Result<null>> => {
  const res = await deleteItemNew({
    route: `${routeOf(quotationId, itemId)}/${lineId}`,
  })
  return {
    success: !!res.success,
    data: null,
    message: res.success ? '' : res.message || 'Erro ao retirar',
  }
}
