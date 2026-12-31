// Complementos do produto (Maicol, 20/12/2026): o que se acrescenta a um item
// depois de lançado (acabamento, pedágio, hospedagem). O complemento é criado
// dentro de um produto, fica salvo e serve a outros; é um registro só, com um
// preço só. Por baixo usa o cadastro de produto, para ter a mesma tabela de
// preço; não aparece na lista de produtos.

import {
  createItemNew,
  getDataOld,
  getItem,
  putItemNew,
  updateItemNew,
} from '@/actions/_cruds'
import { offerProcess, sectorByName } from '@/actions/processes'

export type Complement = {
  id: string
  name: string
  code: string
  isActive: boolean
  sectorId: string
  sector: string
  // A etapa de produção do complemento; nula, não passa pela produção
  stageSectorId: string | null
  stage: string | null
  unitKind: string
  // Centavos por unidade comercial (m², metro, unidade, hora)
  unitPrice: number | null
  // Usa a medida e a quantidade do item em que entra
  followsItem: boolean
  // O que o metro linear conta na medida do item: a largura ou o perímetro
  // (o contorno da peça, 30/12/2026)
  lengthBy?: 'WIDTH' | 'PERIMETER'
  hasTiers: boolean
  // Tem preço por tamanho da folha
  hasFormatPrices?: boolean
  // É oferecido por algum produto de gráfica: só nele o preço por tamanho
  // tem uso, porque o tamanho vem do papel do item (Maicol, 29/12/2026)
  inPrintProduct?: boolean
  // Valor fechado por faixa (PRO): o campo que a venda preenche, o limite
  // dele e onde a tabela começa; nulo, o complemento não tem a tabela
  closedField?: { name: string; limit: number | null; from: number } | null
  // O preço sai da composição do processo (PRO): o tabelado não é o cobrado
  byComposition?: boolean
  // Em quantos produtos este complemento é oferecido
  usedIn: number
}

export type ComplementValues = {
  name: string
  // O setor do cadastro: o da etapa, ou o do produto em que ele nasce
  sectorId: string
  // A etapa de produção para onde o complemento vai; nula, nenhuma
  stageSectorId: string | null
  unitKind: string
  // O preço como a API guarda (por mm², mm… conforme a unidade)
  rawUnitCost: number
  followsItem: boolean
  // Só no metro linear: a largura (padrão) ou o perímetro do item
  lengthBy?: 'WIDTH' | 'PERIMETER'
}

const listOf = (res: { success: boolean; data?: unknown }): Complement[] =>
  res.success ? ((res.data as { data?: Complement[] })?.data ?? []) : []

/** Os complementos que o produto oferece. */
export const getProductComplements = async (productId: string) =>
  listOf(await getItem({ route: `/product/${productId}/complement` }))

/** Todos os complementos da empresa, para acrescentar a um produto. */
export const getAllComplements = async () =>
  listOf(await getItem({ route: '/product-complement' }))

export const saveProductComplements = async ({
  productId,
  complementIds,
}: {
  productId: string
  complementIds: string[]
}) =>
  putItemNew({
    route: `/product/${productId}/complement`,
    data: { complementIds },
  })

// O código do complemento: as letras do nome e um número, para não repetir
const codeOf = (name: string) =>
  `${
    name
      .normalize('NFD')
      .replace(/[^A-Za-z0-9 ]/g, '')
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => word.slice(0, 3))
      .join('')
      .toUpperCase()
      .slice(0, 8) || 'COMP'
  }-${Date.now().toString(36).slice(-4).toUpperCase()}`

/** Cria o complemento no grupo de produtos do produto em que ele nasce. */
export const createComplement = async ({
  values,
  categoryId,
}: {
  values: ComplementValues
  categoryId: string
}) =>
  createItemNew({
    route: '/product',
    data: {
      name: values.name,
      code: codeOf(values.name),
      structure: 'STANDARD',
      isOutsourced: false,
      isComplement: true,
      complementFollowsItem: values.followsItem,
      complementLengthBy: values.lengthBy ?? 'WIDTH',
      categoryId,
      sectorId: values.sectorId,
      technicalDescription: '',
      allowEditValues: false,
      allowEditDescription: false,
      items: [
        {
          name: values.name,
          unitKind: values.unitKind,
          unitCost: values.rawUnitCost,
          salePrice: values.rawUnitCost,
          sectorId: values.stageSectorId,
        },
      ],
      productionStages: [],
    },
  })

// O básico de todo processo é nome, preço e forma de cobrar (Maicol,
// 30/12/2026), também no PRO. O preço e as tabelas ficam no cadastro de venda
// do processo; aqui ele é criado e ligado ao processo que já existe. Fica no
// primeiro grupo de produtos do setor do processo ou, na falta, da empresa.
export const createProcessSale = async ({
  processId,
  name,
  sector,
  unitKind,
  rawUnitCost,
  followsItem,
  lengthBy,
}: {
  processId: string
  name: string
  // O nome do setor do processo
  sector: string
  unitKind: string
  rawUnitCost: number
  followsItem: boolean
  lengthBy?: 'WIDTH' | 'PERIMETER'
}): Promise<{ success: boolean; message?: string }> => {
  const [sectorOf, groupsRes] = await Promise.all([
    sectorByName(sector),
    getDataOld({
      route: 'productGroupTotalsRouteBySector',
      perPage: '999999',
    }),
  ])
  // Só os grupos ativos servem de casa para o cadastro de venda
  const groups = (
    (groupsRes?.data ?? []) as {
      sectorId: string
      groups: { id: string; isActive?: boolean }[]
    }[]
  )
    .map((group) => ({
      ...group,
      groups: (group.groups ?? []).filter((row) => row.isActive !== false),
    }))
    .filter((group) => group.groups.length)
  const sectorId = sectorOf?.id ?? null
  const home = groups.find((group) => group.sectorId === sectorId) ?? groups[0]
  if (!home) {
    return {
      success: false,
      message:
        'Cadastre um grupo de produtos antes de dar preço ao processo. Fica em Cadastros › Produtos, no botão Grupos de produtos.',
    }
  }
  const created = await createComplement({
    values: {
      name,
      sectorId: sectorId ?? home.sectorId,
      // Só o setor de produção vira etapa; o processo de outro setor
      // (Administração, Comercial) é cobrado sem passar pela produção
      stageSectorId: sectorOf?.isStage ? sectorId : null,
      unitKind,
      rawUnitCost,
      followsItem,
      lengthBy,
    },
    categoryId: home.groups[0].id,
  })
  const productId = created.success
    ? (created.data as { id?: string } | undefined)?.id
    : undefined
  if (!productId) {
    return {
      success: false,
      message:
        created.message || 'Não foi possível gravar o preço do processo.',
    }
  }
  const linked = await offerProcess({ processId, productId })
  return linked.success
    ? { success: true }
    : { success: false, message: linked.message }
}

/** Muda o nome, o setor, a forma de cobrar ou o preço do complemento. */
export const updateComplement = async ({
  id,
  values,
}: {
  id: string
  values: ComplementValues
}) => {
  // A unidade de venda do complemento, para alterar a mesma linha
  const current = await getItem({ route: `/product/${id}` })
  const item = current.success
    ? (current.data as { items?: { id: string }[] })?.items?.[0]
    : undefined
  if (!item) {
    return {
      success: false,
      message: 'Não foi possível abrir o processo.',
    }
  }
  return updateItemNew({
    route: `/product/${id}`,
    data: {
      name: values.name,
      sectorId: values.sectorId,
      complementFollowsItem: values.followsItem,
      // Sem informar, fica como está
      ...(values.lengthBy ? { complementLengthBy: values.lengthBy } : {}),
      items: [
        {
          id: item.id,
          name: values.name,
          unitKind: values.unitKind,
          unitCost: values.rawUnitCost,
          sectorId: values.stageSectorId,
        },
      ],
    },
  })
}

/** Se o processo usa a medida e a quantidade do item em que entra. */
export const setComplementFollows = async ({
  id,
  followsItem,
}: {
  id: string
  followsItem: boolean
}) =>
  updateItemNew({
    route: `/product/${id}`,
    data: { complementFollowsItem: followsItem },
  })

// Preço do complemento por tamanho da folha (Maicol, 23/12/2026): a
// plastificação custa um valor no A4 e outro no A3. O tamanho vem do papel do
// item; o tamanho sem preço usa o preço do cadastro.
export type ComplementFormatPrices = {
  id: string
  name: string
  // Tem preço por quantidade: ao gravar por tamanho, ele deixa de valer
  hasTiers: boolean
  rows: {
    // "A4", "A3_PLUS" ou a medida em mm ("330x480")
    format: string
    label: string
    // Centavos por unidade comercial; nulo, vale o do cadastro
    unitPrice: number | null
  }[]
}

export const getComplementFormatPrices = async (complementId: string) => {
  const res = await getItem({
    route: `/product-complement/${complementId}/format-price`,
  })
  return res.success
    ? ((res.data as { data?: ComplementFormatPrices })?.data ?? null)
    : null
}

export const saveComplementFormatPrices = async ({
  complementId,
  rows,
}: {
  complementId: string
  rows: { format: string; unitPrice: number | null }[]
}) =>
  putItemNew({
    route: `/product-complement/${complementId}/format-price`,
    data: { rows },
  })
