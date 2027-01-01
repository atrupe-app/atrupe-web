/* eslint-disable react-hooks/exhaustive-deps */
'use client'
import { InfoHint } from '@/components/common/InfoHint'
import React, { useCallback, useEffect } from 'react'
// UI component Imports
import { discountOverBase } from '@/lib/discountLimit'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Form } from '@/components/ui/form'

// Component Imports
import { FormInput } from '@/components/common/form/FormInput'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { FormTextarea } from '@/components/common/form/FormTextarea'
import { AiContextButton } from '@/components/ai/AiContextButton'
import { UnitOfMeasureField } from '@/components/common/form/global-inputs/UnitOfMeasureField'

// Icon Imports
import { PermissionGate } from '@/components/common/PermissionGate'
import {
  IconArrowLeft,
  IconCircleCheck,
  IconHelpCircle,
  IconPhoto,
} from '@tabler/icons-react'
import { ICON_SIZE } from '@/components/ui/icon'

// Third-party Imports
import { FormBrlInput } from '@/components/common/form/FormBrlInput'
import { zodResolver } from '@hookform/resolvers/zod'
import { useFieldArray, useForm } from 'react-hook-form'

import { useProductDetail } from '@/hooks/queries/useProductDetail'
import { useQuotation } from '@/contexts/quotationContext'
import { ProductImageUpload } from '@/components/common/form/global-inputs/ProductImageUpload'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { MeasurementInput } from '@/components/common/form/global-inputs/products/MeasurementInput'
import type { UnitKind } from '@/app/(app-sidebar)/configuracoes/produtos/[id]/composicao/assembly'
import { unitSymbol } from '@/app/(app-sidebar)/configuracoes/produtos/[id]/composicao/assembly'
import {
  UnitCostInput,
  convertUnitCostToRaw,
} from '@/components/common/form/global-inputs/products/UnitCostInput'
import {
  defaultProductValues,
  productSchema,
  ProductsFormType,
} from './productSchema'
import { createItemNew, getItem, updateItemNew } from '@/actions/_cruds'
import { addItemLine } from '@/actions/quotation-lines'
import { toast } from 'sonner'
import { parseCurrencyToBrl, cn, formatCurrencyToBrl } from '@/lib/utils'
import { useParams } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { getSaleForm } from '@/actions/assembly'
import type { QuotationItemType, QuotationType } from '@/types/sales/quotation'

import { QUOTATION_DATA_QUERY_KEY } from '../../[quotationId]/components/Quotation'
import { FeatureGate } from '@/components/common/FeatureGate'
import { FEATURES } from '@/consts/features'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { useCompositionPrice } from '@/hooks/useCompositionPrice'
import { SaleCompositionFields } from './SaleCompositionFields'
import { SelectBasic } from '@/components/common/form/FormSelect'
import { PrintCountPanel } from './PrintCountPanel'
import {
  PaperColorsPicker,
  pickableByPaperAndColors,
} from './PaperColorsPicker'
import { RentalPeriodPanel, type RentalChange } from './RentalPeriodPanel'
import { OffsetPlanPanel, type OffsetSpec } from './OffsetPlanPanel'
import type { PrintSpec } from '@/actions/print'

import {
  getPriceTiers,
  getProductVariations,
} from '@/actions/product-variations'
import type { ItemComposition } from '../../[quotationId]/composicao/types'

interface Props {
  open: boolean
  editMode?: boolean
  data?: QuotationItemType
  // O que o vendedor já escolheu na composição deste item, ao editar
  composition?: ItemComposition
}

// O item guarda só as escolhas; o resumo, o servidor monta (ORC-10)
const choicesOf = (composition: ItemComposition) => ({
  extras: composition.extras,
  times: composition.times,
  choices: composition.choices,
  optionals: composition.optionals,
  lists: composition.lists,
  notes: composition.notes ?? [],
  images: composition.images ?? [],
})

// Função auxiliar para calcular medida básica baseada no unitKind (valores brutos)
function calculateRawMeasurement(
  item: {
    width?: number | null
    height?: number | null
    length?: number | null
    volume?: number | null
    weight?: number | null
    distance?: number | null
    duration?: number | null
  },
  unitKind: string,
): number {
  switch (unitKind) {
    case 'AREA':
      // Calcular diretamente em mm² (sem conversão)
      return (item.width ?? 0) * (item.height ?? 0)
    case 'LENGTH':
      // Usar comprimento em mm (sem conversão)
      return item.length ?? 0
    case 'CAPACITY':
      // Usar volume em ml (sem conversão)
      return item.volume ?? 0
    case 'WEIGHT':
      // Usar peso em mg (sem conversão)
      return item.weight ?? 0
    case 'DISTANCE':
      // Usar distância em metros (sem conversão)
      return item.distance ?? 0
    case 'DURATION':
      // Usar duração em segundos (sem conversão)
      return item.duration ?? 0
    default:
      return 1
  }
}

export function QuotationProdDetailModal({
  open,
  editMode,
  data,
  composition: savedComposition,
}: Props) {
  const params = useParams()
  // Produto com composição (PRO): o vendedor preenche só o que é editável
  // nela, dentro deste mesmo modal (IP-36, ORC-3)
  const [composition, setComposition] = React.useState<
    ItemComposition | undefined
  >()
  // Sangria, bloco e apostila deste item (gráfica rápida, 12/11/2026):
  // undefined = não mexeu; nulo = volta ao que o produto define
  const [printSpec, setPrintSpec] = React.useState<
    PrintSpec | null | undefined
  >()
  // O fornecedor do produto terceirizado nesta venda (12/11/2026):
  // undefined = não mexeu
  const [supplierId, setSupplierId] = React.useState<string | undefined>()
  // As cores e o tira e retira do trabalho offset: undefined = não mexeu
  const [offsetSpec, setOffsetSpec] = React.useState<OffsetSpec | undefined>()
  // O que o item já tinha gravado, para as cores não apagarem a sangria
  const savedPrintSpec = data?.printSpec
  // O início e a cobrança mensal da locação (área 14): undefined = não mexeu
  const [rental, setRental] = React.useState<RentalChange | undefined>()
  // No celular a imagem fica fechada atrás de um botão: os dados do item vêm
  // primeiro (ajuste de mobile, 20/11/2026)
  const [showImage, setShowImage] = React.useState(false)
  const queryClient = useQueryClient()
  const { quotationData, openChangeModal, targetItem } = useQuotation()
  // const { data: unitOfMeasure } = useUnitOfMeasure()
  // Na edição, o produto é o do item (originalProductId); o productId do
  // contexto é o último produto escolhido para adicionar, e carregava as
  // regras e as escolhas de outro produto (corrigido em 05/10/2026)
  const { data: product, isLoading } = useProductDetail(
    (editMode ? data?.product?.originalProductId : quotationData.productId) ||
      '',
  )

  const { quotationId } = params

  // console.info('PRODUCT: ', product)
  // console.info('DATA: ', data)

  function parseQuotationData(data: QuotationItemType) {
    if (!data) return defaultProductValues
    const newData = {
      ...data,
      productId: data.id ?? null,
      description: data.description ?? null,
      imageUrl: data.image?.url ?? null,
      technicalDescription: data.technicalDescription ?? null,
      quantity: data.product.quantity ?? 1,
      items: data?.product?.compositions.map((item) => {
        return {
          ...item,
          id: item.id ?? null,
          name: item.name ?? null,
          quantity: item?.quantity ?? null,
          // Usar valores diretos do backend sem recalcular
          salePrice: item?.totalValue ?? null,
          unitCost: item?.unitValue ?? null,
          unitKind: item.unitKind ?? null,
          // Manter as dimensões originais da API
          width: item.width || null,
          height: item.height || null,
          length: item.length || null,
          volume: item.volume || null,
          weight: item.weight || null,
          distance: item.distance || null,
          duration: item.duration || null,
        }
      }),
    }
    return newData
  }

  const form = useForm<ProductsFormType>({
    resolver: zodResolver(productSchema),
    values: editMode
      ? (parseQuotationData(data as QuotationItemType) as ProductsFormType)
      : defaultProductValues,
  })

  const {
    handleSubmit,
    control,
    watch,
    reset,
    setValue,
    formState: { isSubmitting },
  } = form

  useEffect(() => {
    if (product && !editMode && open) {
      reset({
        ...product,
        productId: product.id,
        description: product.name as unknown as string,
        technicalDescription:
          product?.technicalDescription as unknown as string,
        quantity: Number(product.quantity ?? 1),
        items: product.items.map((item) => ({
          ...item,
          name: item.name,
          // Quantidade mínima do cadastro (27/10/2026): o item simples por
          // unidade nasce com ela; nas outras unidades ela é o mínimo
          // cobrado (0,5 m² a R$ 100 o m² = R$ 50)
          quantity:
            product.items.length === 1 &&
            (item.unitKind || 'UNITY') === 'UNITY' &&
            Number(product.minQuantity) > 0
              ? Math.ceil(Number(product.minQuantity))
              : (item.quantity ?? 1),
          salePrice: item.salePrice,
          unitCost: item.unitCost,
        })),
      })
      if (product.items.length === 1 && Number(product.minQuantity) > 0) {
        const { total, measurementValue } = calculateSalesValue(0)
        setValue('items.0.salePrice', total)
        setValue('items.0.measurementValue', measurementValue)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product, reset, open])

  const items = useFieldArray({
    control: form.control,
    name: 'items',
  })
  // Quantidade mínima do cadastro (27/10/2026), na unidade comercial do
  // produto (0,5 m², 3 un), convertida para a medida bruta do cálculo. Vale
  // para o item simples: abaixo dela, o item é cobrado pelo mínimo; a medida
  // digitada permanece
  const minimumRaw = (index: number): number => {
    if (index !== 0 || (watch('items') || []).length !== 1) return 0
    const min = Number(product?.minQuantity)
    if (!(min > 0)) return 0
    const kind = watch('items.0.unitKind') ?? 'UNITY'
    return min / convertUnitCostToRaw(kind, 1)
  }
  const measuredRaw = (index: number): number => {
    const item = (watch('items') || [])[index]
    if (!item) return 0
    return (
      calculateRawMeasurement(item, item.unitKind ?? 'UNITY') *
      Number(item.quantity || 1)
    )
  }
  const belowMinimum = (index: number) => {
    const min = minimumRaw(index)
    return min > 0 && measuredRaw(index) < min
  }
  const minimumNote = (index: number) => {
    const min = Number(product?.minQuantity)
    const kind = (watch(`items.${index}.unitKind`) ?? 'UNITY') as UnitKind
    const unit = unitSymbol[kind] || 'un'
    const shown = min.toLocaleString('pt-BR', { maximumFractionDigits: 3 })
    return `Mínimo de ${shown} ${unit}: o item é cobrado por ${shown} ${unit}.`
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const calculateSalesValue = (index: number) => {
    const compositions = watch('items')
    const item = compositions[index]
    if (!item)
      return {
        total: 0,
        measurementValue: 0,
      }
    const minRaw = minimumRaw(index)

    // Em modo de edição, recalcular baseado na nova quantidade
    if (editMode && item.salePrice) {
      const quantity = Number(item.quantity || 1)
      const productQuantity = Number(watch('quantity') || 1)
      const items = watch('items') ?? []

      const measurement = (): number => {
        const basicMeasurement = calculateRawMeasurement(
          item,
          item.unitKind ?? 'UNITY',
        )

        // Para produto simples (apenas 1 item): multiplicar apenas pela quantidade
        // Para produto composto (múltiplos itens): multiplicar por ambas as quantidades
        const isSimpleProduct = items.length === 1
        return isSimpleProduct
          ? basicMeasurement * quantity
          : basicMeasurement * quantity * productQuantity
      }

      const measurementValue = item.unitCost * Math.max(measurement(), minRaw)
      // O valor da linha é em centavos inteiros (01/01/2027): o preço por m²
      // vezes a medida dava fração (R$ 91,354437), e ela era gravada no item
      const total = Math.round(measurementValue)

      return {
        measurementValue,
        total,
      }
    }

    // Lógica original para novos itens
    const quantity = Number(item.quantity || 1)
    const productQuantity = Number(watch('quantity') || 1)
    const items = watch('items') ?? []

    const measurement = (): number => {
      const basicMeasurement = calculateRawMeasurement(
        item,
        item.unitKind ?? 'UNITY',
      )

      // Para produto simples (apenas 1 item): multiplicar apenas pela quantidade
      // Para produto composto (múltiplos itens): multiplicar por ambas as quantidades
      const isSimpleProduct = items.length === 1
      return isSimpleProduct
        ? basicMeasurement * quantity
        : basicMeasurement * quantity * productQuantity
    }

    const measurementValue = item.unitCost * Math.max(measurement(), minRaw)

    // Em centavos inteiros, como na edição
    const total = Math.round(measurementValue)

    return {
      measurementValue,
      total,
    }
  }

  const calculateFinalValue = useCallback((): number => {
    const items = watch('items')
    let total = 0

    items.forEach((item, index) => {
      const { total: saleValue } = calculateSalesValue(index)
      total += saleValue
    })

    // O calculateSalesValue já inclui a quantidade do produto principal
    // para novos itens, então não precisamos multiplicar novamente
    return total
  }, [calculateSalesValue, watch])

  // Preço por faixa de quantidade (FQ-1, FQ-2): a faixa vale para o total,
  // e muda o valor por unidade do item simples conforme a quantidade
  const tierProductId = product?.id || data?.product?.originalProductId || null
  const { hasFeature } = usePlanFeatures()
  const itemQuantity = Number(watch('items.0.quantity') || 1)
  // A unidade do item manda (fix da medida do item): sem ela, vale a unidade
  const itemUnitKind = watch('items.0.unitKind') ?? 'UNITY'
  // Item por unidade com largura ou altura gravada (vem do legado ou do
  // cadastro): só então a medida aparece; sem ela, o item é só quantidade
  // O impresso da gráfica (tipo Gráfica ou Offset, com Papéis no plano)
  // sempre pede largura e altura: é a medida da peça que conta as folhas
  // (12/12/2026). Antes, o item novo por unidade não tinha onde digitar a
  // medida, e o quadro Folhas nunca aparecia
  const productStructure = (product as { structure?: string } | undefined)
    ?.structure
  const isPrintedItem =
    hasFeature(FEATURES.PRODUCTS.PAPER_REGISTER) &&
    (productStructure === 'SHEET' || productStructure === 'OFFSET') &&
    (watch('items') || []).length === 1
  // O tamanho da peça na gráfica rápida do LITE (Maicol, 20/12/2026): ao
  // lado da quantidade o vendedor escolhe Folha inteira (a medida é a do
  // papel, só para ver) ou Personalizado (digita a largura e a altura). O
  // item já abre como o cadastro do produto diz. Na edição do item o produto
  // vem pela consulta abaixo
  const pieceProductId = editMode
    ? (data?.product?.originalProductId ?? null)
    : null
  const { data: pieceProductRes } = useQuery({
    enabled:
      open && !!pieceProductId && hasFeature(FEATURES.PRODUCTS.PAPER_REGISTER),
    staleTime: 60_000,
    queryKey: ['product-piece', pieceProductId],
    queryFn: () => getItem({ route: `/product/${pieceProductId}` }),
  })
  const pieceProduct = (product ??
    (pieceProductRes?.success ? pieceProductRes.data : undefined)) as
    | {
        id?: string
        structure?: string
        compositionStatus?: string
        freePieceSize?: boolean
        items?: { width?: number | null; height?: number | null }[]
      }
    | undefined
  // No PRO vale igual enquanto a composição não está aprovada (Maicol,
  // 20/12/2026: "manter o que construímos aqui e agregar os recursos do
  // PRO"); aprovada, a medida e as folhas vêm da composição
  const byComposition =
    hasFeature(FEATURES.COSTS.COST_BASE) &&
    pieceProduct?.compositionStatus === 'RELEASED'
  // Com a composição aprovada, a caixa de tamanho vale quando a etapa deixa
  // a medida livre; com a medida fixa na etapa, o item pede só a quantidade
  const printItem =
    hasFeature(FEATURES.PRODUCTS.PAPER_REGISTER) &&
    pieceProduct?.structure === 'SHEET' &&
    (watch('items') || []).length === 1
  const [pieceMode, setPieceMode] = React.useState<'sheet' | 'custom'>('custom')
  useEffect(() => {
    if (!open) return
    if (editMode) {
      const line = data?.product?.compositions?.[0]
      setPieceMode(
        Number(line?.width) > 0 && Number(line?.height) > 0
          ? 'custom'
          : 'sheet',
      )
      return
    }
    const first = pieceProduct?.items?.[0]
    const fixed = Number(first?.width) > 0 && Number(first?.height) > 0
    // Folha inteira só quando o cadastro diz; com medida no produto, com
    // medida livre ou com o servidor antigo, abre em Personalizado
    setPieceMode(
      pieceProduct?.freePieceSize === false && !fixed ? 'sheet' : 'custom',
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editMode, data?.id, pieceProduct?.id, pieceProduct?.freePieceSize])
  const hasUnitSize = (index: number) =>
    (watch(`items.${index}.unitKind`) ?? 'UNITY') === 'UNITY' &&
    (isPrintedItem ||
      litePrint ||
      Number(watch(`items.${index}.width`)) > 0 ||
      Number(watch(`items.${index}.height`)) > 0)
  const showMeasure = (index: number) =>
    (watch(`items.${index}.unitKind`) ?? 'UNITY') !== 'UNITY' ||
    hasUnitSize(index)
  // Quantidade e medida do item para o aproveitamento de folha (AP-5): o
  // formulário guarda milímetros; a composição calcula em metros
  const compositionMeasure = {
    quantity:
      itemQuantity *
      ((watch('items') || []).length > 1 ? Number(watch('quantity') || 1) : 1),
    width: Number(watch('items.0.width') || 0) / 1000,
    height: Number(watch('items.0.height') || 0) / 1000,
  }
  // O produto que acompanha a composição (DC-14, 29/12/2026): o preço é o que
  // ela calcula na medida e com as escolhas do item. Sem o cálculo (faixa de
  // quantidade, sugerido abaixo do custo), vale o do cadastro
  const followsComposition =
    open &&
    !!product?.priceFromComposition &&
    product.compositionStatus === 'RELEASED' &&
    !!composition &&
    (watch('items') || []).length === 1 &&
    compositionMeasure.quantity > 0 &&
    ((watch('items.0.unitKind') ?? 'UNITY') !== 'AREA' ||
      (compositionMeasure.width > 0 && compositionMeasure.height > 0))
  const {
    key: priceKey,
    pending: pricePending,
    price: compositionPrice,
  } = useCompositionPrice(
    followsComposition && product && composition
      ? {
          productId: product.id,
          measure: compositionMeasure,
          extras: composition.extras,
          times: composition.times,
          choices: composition.choices,
          optionals: composition.optionals,
          lists: composition.lists,
        }
      : null,
  )
  const baseUnitCost =
    compositionPrice?.unitCost ?? product?.items?.[0]?.unitCost ?? null

  // Variações do produto (PV-6, do LITE em diante): o vendedor escolhe uma,
  // e o preço e o nome do item seguem a escolha. Com variação escolhida,
  // valem as faixas dela (abaixo)
  const { data: variationsRes } = useQuery({
    enabled:
      !!product?.id &&
      open &&
      !editMode &&
      hasFeature(FEATURES.PRODUCTS.PRODUCT_COMPOSITION),
    staleTime: 60_000,
    queryKey: ['product-variations', product?.id],
    queryFn: () => getProductVariations({ productId: product?.id as string }),
  })
  // Na gráfica, a variação sem preço não fica à venda (15/12/2026): o
  // servidor marca, e ela não é oferecida no item novo
  const variations =
    (watch('items') || []).length === 1
      ? (variationsRes?.data || []).filter(
          (item) => editMode || item.forSale !== false,
        )
      : []
  const [variationId, setVariationId] = React.useState<string | null>(null)
  useEffect(() => {
    if (open) setVariationId(null)
  }, [open, product?.id])
  // Na edição, a variação é a do item: não muda depois de lançado
  const itemVariationId = editMode ? (data?.variation?.id ?? null) : variationId

  // A medida fixa do produto com composição (18/12/2026): quando nenhuma
  // etapa deixa a largura e a altura livres, o orçamento não mostra a medida.
  // É o impresso de tamanho certo, como o cartão de visita: a peça já tem a
  // medida no cadastro, e o vendedor informa só a quantidade
  const saleProductId = product?.id || data?.product?.originalProductId
  const { data: saleFormRes } = useQuery({
    enabled: !!saleProductId,
    staleTime: 60_000,
    queryKey: ['sale-form', saleProductId, itemVariationId],
    queryFn: () =>
      getSaleForm({ productId: saleProductId!, variationId: itemVariationId }),
  })
  const fixedSize = !!saleFormRes?.data?.fixedSize
  const litePrint = printItem && !(byComposition && fixedSize)

  // Faixas, variações e quantidade mínima são do recurso de plano da
  // composição (LITE em diante). Cada variação tem a sua tabela de faixas
  // (correção do LITE, 11/11/2026): com variação escolhida, só a dela vale;
  // a do produto, que a API devolve como herdada, não serve ao preço da
  // variação. Sem tabela própria, vale o preço da variação
  const { data: tiersRes } = useQuery({
    enabled:
      !!tierProductId &&
      open &&
      hasFeature(FEATURES.PRODUCTS.PRODUCT_COMPOSITION),
    staleTime: 60_000,
    queryKey: ['price-tiers', tierProductId, itemVariationId],
    queryFn: () =>
      getPriceTiers({
        productId: tierProductId as string,
        variationId: itemVariationId ?? undefined,
      }),
  })
  const tiers =
    itemVariationId && tiersRes?.inherited ? [] : tiersRes?.data || []
  // Abaixo da tiragem mínima vale o preço da faixa do mínimo (Maicol,
  // 15/12/2026: pediu 200 com mínimo de 500, paga o valor dos 500). Só no
  // vendido por unidade ou por folha: por m², o mínimo é área e a faixa é
  // quantidade
  const minimumUnits =
    (itemUnitKind === 'UNITY' || itemUnitKind === 'SHEET') &&
    Number(product?.minQuantity) > 0
      ? Number(product?.minQuantity)
      : 0
  const tierQuantity = Math.max(itemQuantity, minimumUnits)
  const activeTier =
    tiers.length && (watch('items') || []).length === 1
      ? [...tiers]
          .sort((a, b) => b.from - a.from)
          .find((tier) => tierQuantity >= tier.from) || null
      : null
  // O preço de quem está fora das faixas: o da variação escolhida ou o do
  // produto
  const chosenVariation = variations.find((item) => item.id === variationId)
  const outsideTiersUnitCost =
    chosenVariation && chosenVariation.unitPrice !== null
      ? convertUnitCostToRaw(itemUnitKind, chosenVariation.unitPrice)
      : baseUnitCost
  const chooseVariation = (id: string) => {
    const variation = variations.find((item) => item.id === id)
    if (!variation) return
    setVariationId(id)
    const target =
      variation.unitPrice !== null
        ? convertUnitCostToRaw(itemUnitKind, variation.unitPrice)
        : baseUnitCost
    if (target !== null && target !== undefined) {
      setValue('items.0.unitCost', target)
      const { total, measurementValue } = calculateSalesValue(0)
      setValue('items.0.salePrice', total)
      setValue('items.0.measurementValue', measurementValue)
    }
    if (product?.name) {
      setValue('description', `${product.name} · ${variation.name}`)
    }
  }

  useEffect(() => {
    if (!tiers.length || (watch('items') || []).length !== 1) return
    const target =
      activeTier !== null
        ? convertUnitCostToRaw(itemUnitKind, activeTier.unitPrice)
        : outsideTiersUnitCost
    if (target === null || target === undefined) return
    if (Number(watch('items.0.unitCost')) === target) return
    setValue('items.0.unitCost', target)
    const { total, measurementValue } = calculateSalesValue(0)
    setValue('items.0.salePrice', total)
    setValue('items.0.measurementValue', measurementValue)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemQuantity, activeTier?.from, tiers.length, tiersRes, variationId])

  // Na edição, o preço gravado fica até a medida ou a escolha mudar
  const savedPriceKey = React.useRef<string | null>(null)
  useEffect(() => {
    savedPriceKey.current = null
  }, [open, data?.id])
  useEffect(() => {
    if (!priceKey || pricePending) return
    if (editMode && savedPriceKey.current === null) {
      savedPriceKey.current = priceKey
      return
    }
    if (editMode && savedPriceKey.current === priceKey) return
    // Mudou uma vez: daqui em diante o preço segue a medida, mesmo que ela
    // volte à gravada
    if (editMode) savedPriceKey.current = ''
    // Com faixa de quantidade, o preço é o dela (efeito acima)
    if (activeTier || baseUnitCost === null) return
    setValue('items.0.unitCost', baseUnitCost)
    const { total, measurementValue } = calculateSalesValue(0)
    setValue('items.0.salePrice', total)
    setValue('items.0.measurementValue', measurementValue)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [priceKey, pricePending, baseUnitCost, open, product?.id])

  // Limite de desconto já na janela do produto (ALT-8, decisão de
  // 24/10/2026): com o preço editado abaixo do cadastro, o orçamento inteiro
  // é medido contra o preço base, a mesma conta da janela Valores. O preço do
  // cadastro é o do produto, o da variação escolhida ou o da faixa de
  // quantidade. Na edição de item com variação o preço dela não está aqui:
  // o aviso fica com a janela Valores
  const formItems = watch('items') || []
  const catalogUnitOf = (index: number): number | null => {
    if (formItems.length === 1) {
      if (itemVariationId) {
        if (activeTier)
          return convertUnitCostToRaw(itemUnitKind, activeTier.unitPrice)
        if (editMode) return null
        const variation = variations.find((v) => v.id === itemVariationId)
        if (variation?.unitPrice !== null && variation?.unitPrice !== undefined)
          return convertUnitCostToRaw(itemUnitKind, variation.unitPrice)
        return baseUnitCost
      }
      if (activeTier)
        return convertUnitCostToRaw(itemUnitKind, activeTier.unitPrice)
      return baseUnitCost
    }
    return product?.items?.[index]?.unitCost ?? null
  }
  let itemBase: number | null = 0
  formItems.forEach((item, index) => {
    if (itemBase === null) return
    const unit = Number(item?.unitCost || 0)
    const catalog = catalogUnitOf(index)
    if (!unit || catalog === null || catalog === undefined) {
      itemBase = null
      return
    }
    const { measurementValue } = calculateSalesValue(index)
    itemBase += (measurementValue / unit) * catalog
  })
  const typedTotal = calculateFinalValue()
  // Na edição, o desconto que o item já tem continua valendo
  const itemDiscount =
    editMode && data
      ? Math.max(
          (data.totalValue || 0) +
            (data.addition || 0) +
            (data.linesTotal || 0) -
            (data.finalValue || 0),
          0,
        )
      : 0
  // O orçamento aberto, do cache da tela (a mesma chave do detalhe)
  const quotation = queryClient.getQueryData<QuotationType>([
    'quotation-data',
    quotationId,
  ])
  const maxDiscount = quotation?.seller?.maxDiscount
  const baseOfItem = itemBase ?? 0
  const priceLimit =
    (product?.allowEditValues || data?.allowEditValues) &&
    baseOfItem > 0 &&
    typedTotal < baseOfItem &&
    maxDiscount !== null &&
    maxDiscount !== undefined
      ? discountOverBase(
          [
            ...(quotation?.quotationItems ?? []).filter(
              (item) => item.id !== data?.id,
            ),
            { id: '__item', basePrice: baseOfItem },
          ],
          quotation?.paymentConditions?.discount?.discountTotal || 0,
          { id: '__item', effective: typedTotal - itemDiscount },
        )
      : null
  const exceedsPriceLimit =
    !!priceLimit && priceLimit.percentage > (maxDiscount ?? 0)

  // O aviso só vale com o preço calculado no campo: o gravado e o digitado
  // são do vendedor
  const usesCompositionPrice =
    !!compositionPrice &&
    Math.abs(
      Number(watch('items.0.unitCost') || 0) - compositionPrice.unitCost,
    ) <=
      compositionPrice.unitCost * 1e-6

  // O item de uma linha só que pede apenas a quantidade (sem largura nem
  // altura): ela sobe para o lado da unidade comercial, junto da imagem, em
  // vez de ocupar sozinha uma linha da largura da janela (Maicol, 30/12/2026)
  const quantityOnTop =
    (watch('items') || []).length === 1 &&
    ((fixedSize && itemUnitKind === 'UNITY') || !showMeasure(0))

  // Quantas linhas de campos ficam ao lado da imagem: três quando há a
  // escolha da variação (papel e cores, ou a caixa de variação) ou o nome
  // dela na edição; duas sem variação. A caixa da imagem muda de tamanho
  // com isso, sempre em 4:3
  const threeRowsBesideImage =
    variations.length > 0 || (editMode && !!data?.variation)

  // O campo da quantidade de uma linha do item. Fica numa função porque
  // entra em dois lugares: junto da medida, na linha dos campos, ou no topo,
  // ao lado da unidade comercial, quando o item só pede a quantidade
  const quantityFieldOf = (index: number, width?: string) => (
    <FormInput<ProductsFormType>
      name={`items.${index}.quantity`}
      label="Quantidade"
      type="number"
      min={0}
      // Abaixo da quantidade mínima do produto, a quantidade
      // fica em vermelho, junto do aviso (Maicol, 15/12/2026)
      className={
        belowMinimum(index)
          ? // O campo com adorno põe a classe na moldura: o
            // [&_input] leva a cor ao número
            'border-error-500 font-semibold text-error-600 [&_input]:font-semibold [&_input]:text-error-600'
          : undefined
      }
      startAdornment={
        items?.fields?.length > 1 ? (
          <span className="text-gray-500 text-md">
            {Number(watch('quantity')) || 1}x
          </span>
        ) : undefined
      }
      endAdornment={
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger
              type="button"
              aria-label="Ajuda sobre a quantidade"
              // Alvo de 24 px, o mínimo para toque (axe,
              // crítica de 25/11/2026)
              className="-m-1 inline-flex rounded p-1"
            >
              <IconHelpCircle
                aria-hidden
                size={ICON_SIZE.sm}
                className="text-gray-400"
              />
            </TooltipTrigger>
            <TooltipContent className="w-[205px] text-center">
              <p>Esta quantidade é multiplicada pela quantidade do item</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      }
      // 100 px no celular: quantidade, largura e altura
      // cabem na mesma linha em 390 px
      width={width ?? 'max-sm:basis-full flex-[1_0_100px] sm:flex-[1_0_130px]'}
      additionalOnChange={() => {
        const { total, measurementValue } = calculateSalesValue(index)
        setValue(`items.${index}.salePrice`, total)
        setValue(`items.${index}.measurementValue`, measurementValue)
      }}
    />
  )

  if (!open) return null

  function handleToggleModal(open: boolean) {
    openChangeModal(open, 'productDetail')
    if (!open) reset()
  }

  const canEditValue = product?.allowEditValues || data?.allowEditValues

  const canEditDescription =
    product?.allowEditDescription || data?.allowEditDescription

  async function onSubmit(data: ProductsFormType) {
    if (!editMode && variations.length > 0 && !variationId) {
      toast.error('Escolha a variação do produto')
      return
    }
    // O material do produto com marca e cor: a produção precisa saber qual
    if (composition?.missing?.length) {
      toast.error(
        `Falta escolher a marca ou a cor de ${composition.missing[0]}.`,
      )
      return
    }
    // Função auxiliar para omitir campos undefined (null é mantido para limpar campos no backend)
    // eslint-disable-next-line
    const omitUndefined = (obj: Record<string, any>) => {
      return Object.fromEntries(
        Object.entries(obj).filter(([_, value]) => value !== undefined),
      )
    }

    // ✅ Payload ajustado conforme orientação do backend
    const newFormData = omitUndefined({
      productId: data.productId,
      quantity: data.quantity,
      description: data.description,
      technicalDescription: canEditDescription
        ? data.technicalDescription?.trim()
          ? data.technicalDescription.trim()
          : null
        : undefined,
      imageUrl: data.imageUrl || undefined,
      items: data?.items?.map((item) =>
        omitUndefined({
          id: item.id,
          quantity: item.quantity,
          unitCost: item.unitCost,
          // Remover unitKind - API não atualiza este campo
          // Valores brutos das dimensões - omitir campos null
          width: item.width || undefined,
          height: item.height || undefined,
          length: item.length || undefined,
          weight: item.weight || undefined,
          volume: item.volume || undefined,
          distance: item.distance || undefined,
          duration: item.duration || undefined,
          salePrice: item.salePrice,
        }),
      ),
      // A variação escolhida e as escolhas da composição vão no item; o
      // servidor calcula o retrato da venda (ORC-10)
      variationId: !editMode && variationId ? variationId : undefined,
      composition: composition ? choicesOf(composition) : undefined,
      // O valor já saiu da composição: o servidor não o calcula de novo
      compositionPriced: !editMode && compositionPrice ? true : undefined,
    })
    if (printSpec !== undefined || offsetSpec !== undefined) {
      // A sangria do item e as cores do trabalho offset vão juntas
      Object.assign(newFormData, {
        printSpec: {
          ...(printSpec !== undefined ? printSpec : savedPrintSpec),
          ...(offsetSpec ?? {}),
        },
      })
    }
    if (supplierId !== undefined) {
      Object.assign(newFormData, { supplierId })
    }
    if (rental !== undefined) {
      Object.assign(newFormData, rental)
    }

    // console.info('SUBMIT:', newFormData)

    // Com item de destino, o produto entra dentro dele como linha, pelo
    // preço da tabela (variação, faixa e mínimo), em vez de virar item novo
    if (!editMode && targetItem) {
      const lines = data.items ?? []
      const first = lines[0]
      if (!first || lines.length > 1) {
        toast.error(
          'Este produto tem mais de uma unidade de venda e ainda não entra dentro de outro item. Adicione como item separado.',
        )
        return
      }
      const kind = first.unitKind ?? 'UNITY'
      const pieces = (data.quantity || 1) * (first.quantity || 1)
      // Por área e por metro a linha leva a medida (em metros); por hora,
      // peso, volume ou distância, a quantidade já é o total vendido
      const scale: Record<string, number> = {
        DURATION: 3600,
        WEIGHT: 1_000_000,
        CAPACITY: 1000,
        DISTANCE: 1000,
      }
      const measure =
        kind === 'AREA'
          ? {
              quantity: pieces,
              width: (first.width ?? 0) / 1000,
              height: (first.height ?? 0) / 1000,
            }
          : kind === 'LENGTH'
            ? { quantity: pieces, width: (first.length ?? 0) / 1000, height: 0 }
            : {
                quantity: scale[kind]
                  ? (pieces * calculateRawMeasurement(first, kind)) /
                    scale[kind]
                  : pieces,
                width: 0,
                height: 0,
              }
      const target = targetItem
      const res = await addItemLine({
        quotationId: String(quotationId),
        itemId: target.id,
        line: {
          kind: 'PART',
          productId: data.productId,
          variationId: variationId ?? undefined,
          followsBase: false,
          measure,
        },
      })
      if (!res.success) {
        toast.error(res.message)
        return
      }
      handleToggleModal(false)
      toast.success(`Adicionado dentro de ${target.name}`)
      queryClient.invalidateQueries({ queryKey: [QUOTATION_DATA_QUERY_KEY] })
      reset()
      return
    }

    if (editMode) {
      const res = await updateItemNew({
        route: `/sale/quotation/update-product/${data?.productId}`,
        data: newFormData,
      })

      if (!res.success) {
        toast.error(res.message)
        return
      }

      // Mudou a medida do item: o servidor refaz as linhas acrescentadas
      // que acompanham a base; as de medida própria ficam (05/10/2026)
      const changed =
        (res.data as { linesRecalculated?: number } | undefined)
          ?.linesRecalculated ?? 0
      if (changed) {
        toast.info(
          changed === 1
            ? 'Uma linha acrescentada foi recalculada com a medida nova'
            : `${changed} linhas acrescentadas foram recalculadas com a medida nova`,
        )
      }
      handleToggleModal(false)
      toast.success('Item editado')
      await queryClient.invalidateQueries({
        queryKey: [QUOTATION_DATA_QUERY_KEY],
      })
      // A O.S. aprovada também edita o item por aqui (PO, 14/10/2026)
      queryClient.invalidateQueries({ queryKey: ['order-data'] })
      reset()
      return
    }

    const res = await createItemNew({
      route: `/sale/quotation/${quotationId}/add-product`,
      data: newFormData,
    })

    if (!res.success) {
      toast.error(res.message)
      return
    }

    handleToggleModal(false)
    toast.success('Item adicionado')
    // Ao concluir o item, a lista abre os complementos do produto dele, se
    // houver (Maicol, 20/12/2026)
    if (product?.id) {
      window.dispatchEvent(
        new CustomEvent('atrupe:item-added', {
          detail: { productId: product.id },
        }),
      )
    }
    queryClient.invalidateQueries({
      queryKey: [QUOTATION_DATA_QUERY_KEY],
    })
    reset()
  }

  // function getPriceLabel(unitKind: string): string {
  //   const label = unitOfMeasure?.find((unit) => unit.kind === unitKind)?.name

  //   return label || ''
  // }

  return (
    <Dialog open={open} onOpenChange={handleToggleModal}>
      <DialogContent className="sm:max-w-[90%] lg:max-w-[950px]">
        <DialogHeader>
          <DialogTitle>
            <div className="flex items-center gap-4">
              {isLoading ? (
                <Skeleton className="h-5 w-48" />
              ) : (
                <span>{product?.name || items?.fields[0]?.name}</span>
              )}
              {!editMode && targetItem && (
                <span className="text-sm font-normal text-gray-600">
                  Entra dentro de {targetItem.name}, pelo preço da tabela
                </span>
              )}
            </div>
          </DialogTitle>
          <DialogDescription hidden></DialogDescription>
        </DialogHeader>
        <DialogBody className={cn(isLoading && 'opacity-50')}>
          <Form {...form}>
            <form
              id="new-product"
              onSubmit={handleSubmit(onSubmit)}
              className="flex flex-col gap-5"
              noValidate
            >
              {/* O topo (24/11/2026): a imagem à esquerda e a descrição e a
                  unidade comercial à direita; os campos de preenchimento
                  embaixo, na largura toda */}
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <Button
                  type="button"
                  variant="neutralOutline"
                  size="sm"
                  LeftIcon={IconPhoto}
                  className="self-start sm:hidden"
                  aria-expanded={showImage}
                  onClick={() => setShowImage((value) => !value)}
                >
                  {showImage ? 'Ocultar imagem' : 'Imagem do produto'}
                </Button>
                <div
                  className={cn(
                    // A caixa da imagem fica sempre em 4:3, a proporção da
                    // foto do produto (Maicol, 30/12/2026). Com três linhas
                    // de campos ao lado (descrição, papel e cores, unidade
                    // com quantidade) ela tem a altura delas: 352 × 264. Com
                    // duas, a menor em que a caixa de enviar cabe: 264 × 198
                    'flex aspect-[4/3] w-full shrink-0 items-stretch justify-stretch',
                    threeRowsBesideImage ? 'sm:w-[352px]' : 'sm:w-[264px]',
                    !showImage && 'max-sm:hidden',
                  )}
                >
                  <ProductImageUpload<ProductsFormType>
                    control={control}
                    name="imageUrl"
                    className="w-full h-full"
                    // Reduz sozinha, como o cadastro de produtos: a foto acima
                    // de 50 KB era recusada sem explicação (Lívia, 07/12/2026)
                    compress="small"
                    // A caixa enche a altura dos campos ao lado
                    fill
                  />
                </div>
                <div
                  className={cn(
                    'flex min-w-0 flex-1 flex-col gap-4',
                    // As três linhas ocupam a altura da imagem: a primeira
                    // no alto dela e a última na base, com ou sem o aviso
                    // de escolher o papel
                    threeRowsBesideImage &&
                      'sm:justify-between sm:self-stretch',
                  )}
                >
                  <FormInput<ProductsFormType>
                    name="description"
                    label="Descrição do item"
                    width="w-full"
                    placeholder="Digite aqui"
                    disabled={!canEditDescription}
                  />
                  {editMode && data?.variation && (
                    <p className="w-full text-sm text-gray-700">
                      <span className="font-medium">Variação:</span>{' '}
                      {data.variation.name}
                    </p>
                  )}
                  {/* Variação numa caixa de escolha, como a unidade comercial
                      (12/12/2026): o produto pode ter muitas, e os botões
                      lado a lado tomavam a tela */}
                  {pickableByPaperAndColors(variations) ? (
                    // O impresso com papel e cores em todas as variações:
                    // duas caixas, em vez de uma lista comprida (13/12/2026)
                    <PaperColorsPicker
                      variations={variations}
                      variationId={variationId}
                      onChoose={chooseVariation}
                      onClear={() => setVariationId(null)}
                    />
                  ) : variations.length > 0 ? (
                    <div className="w-full space-y-1.5">
                      <label
                        htmlFor="item-variation"
                        className="text-sm font-medium text-gray-700"
                      >
                        Variação
                      </label>
                      <Select
                        value={variationId ?? undefined}
                        onValueChange={chooseVariation}
                      >
                        <SelectTrigger id="item-variation">
                          <SelectValue placeholder="Escolha a variação" />
                        </SelectTrigger>
                        <SelectContent>
                          {variations.map((variation) => (
                            <SelectItem key={variation.id} value={variation.id}>
                              {variation.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {!variationId && (
                        <p className="text-xs text-gray">
                          Escolha a variação para o preço e o nome do item.
                        </p>
                      )}
                    </div>
                  ) : null}
                  {items?.fields?.length === 1 &&
                    (quantityOnTop ? (
                      <div className="flex w-full flex-wrap gap-4">
                        <UnitOfMeasureField
                          name="items.0.unitKind"
                          width="max-sm:basis-full min-w-[180px] flex-1"
                          disabled
                        />
                        {quantityFieldOf(
                          0,
                          'max-sm:basis-full sm:w-[180px] sm:flex-none',
                        )}
                      </div>
                    ) : (
                      <UnitOfMeasureField
                        name="items.0.unitKind"
                        width="w-full"
                        disabled
                      />
                    ))}
                  {/* Produto com mais de uma parte: a quantidade do item fica
                      aqui em cima, ao lado da imagem, e não numa linha só
                      dela (Maicol, 22/12/2026) */}
                  {items?.fields?.length > 1 && (
                    <FormInput<ProductsFormType>
                      name="quantity"
                      label="Quantidade do item"
                      type="number"
                      min={1}
                      width="w-full sm:max-w-[200px]"
                    />
                  )}
                </div>
              </div>
              <div
                className={cn(
                  'flex flex-wrap',
                  items?.fields?.length > 1 ? 'gap-3' : 'gap-4',
                )}
              >
                {items?.fields?.map((item, index) => {
                  // Os três campos entram em ordens diferentes conforme a
                  // medida do item (abaixo); por isso ficam prontos aqui
                  // Com um item só, a unidade comercial fica no topo, ao lado
                  // da imagem
                  const unitField =
                    items.fields.length === 1 ? null : (
                      <UnitOfMeasureField
                        name={`items.${index}.unitKind`}
                        width="max-sm:basis-full flex-[1_0_160px]"
                        disabled
                      />
                    )
                  const quantityField = quantityFieldOf(index)
                  const measureField = (
                    <MeasurementInput<ProductsFormType>
                      control={control}
                      index={index}
                      unitKind={watch(`items.${index}.unitKind`) ?? 'UNITY'}
                      belowMinimum={belowMinimum(index)}
                      onHasChanged={() => {
                        const { total, measurementValue } =
                          calculateSalesValue(index)
                        setValue(`items.${index}.salePrice`, total)
                        setValue(
                          `items.${index}.measurementValue`,
                          measurementValue,
                        )
                      }}
                    />
                  )
                  // Folha inteira ou Personalizado, ao lado da quantidade
                  const sheetPaper = (
                    chosenVariation ??
                    (data?.variation as typeof chosenVariation | undefined)
                  )?.paper
                  const pieceField =
                    litePrint && index === 0 ? (
                      <div className="flex flex-[1_0_170px] flex-col max-sm:basis-full">
                        <Label htmlFor="item-piece-mode" className="mb-2">
                          Tamanho
                        </Label>
                        <Select
                          value={pieceMode}
                          onValueChange={(value) => {
                            setPieceMode(value as 'sheet' | 'custom')
                            if (value === 'sheet') {
                              // A folha inteira não guarda medida no item
                              setValue('items.0.width', null as never)
                              setValue('items.0.height', null as never)
                            }
                          }}
                        >
                          <SelectTrigger id="item-piece-mode">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="sheet">Folha inteira</SelectItem>
                            <SelectItem value="custom">
                              Personalizado
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    ) : null
                  // Na folha inteira a medida é a do papel, só para ver
                  const sheetMeasure = (
                    <>
                      {(
                        [
                          ['Largura', sheetPaper?.sheetWidth],
                          ['Altura', sheetPaper?.sheetHeight],
                        ] as const
                      ).map(([label, value]) => (
                        <div
                          key={label}
                          className="flex flex-[1_0_100px] flex-col sm:flex-[1_0_130px]"
                        >
                          <Label
                            htmlFor={`item-sheet-${label}`}
                            className="mb-2"
                          >
                            {label}
                          </Label>
                          <Input
                            id={`item-sheet-${label}`}
                            disabled
                            readOnly
                            value={value ? String(value) : ''}
                            placeholder="Do papel"
                            endAdornment={<span className="text-sm">mm</span>}
                          />
                        </div>
                      ))}
                    </>
                  )
                  return (
                    <div
                      className={cn(
                        'relative flex w-full min-w-0 flex-wrap',
                        // Com mais de uma parte, cada uma num quadro, com os
                        // campos juntos (Maicol, 22/12/2026)
                        items.fields.length > 1
                          ? 'gap-x-3 gap-y-2 rounded-lg border border-gray-200 p-3'
                          : 'gap-4',
                      )}
                      key={item.id}
                    >
                      {/* Com um item só, o nome repete o título e a
                          descrição: no celular sai, para sobrar espaço */}
                      <span
                        className={cn(
                          'text-sm font-semibold text-gray-700 leading-4 w-[100%]',
                          items.fields.length > 1 ? 'mb-1' : 'my-2',
                          // Com um item só, o nome repete o título e a descrição
                          items.fields.length === 1 && 'hidden',
                        )}
                      >
                        {item?.name}
                      </span>
                      {/* Item por unidade (26/10/2026): com largura ou altura
                          gravada, a medida fica na linha da quantidade e a
                          unidade comercial desce para a linha dos preços; sem
                          medida, os campos de medida não aparecem */}
                      {/* Com a medida fixa do cadastro (18/12/2026), o item
                          por unidade mostra só a quantidade */}
                      {!(fixedSize && itemUnitKind === 'UNITY') &&
                      hasUnitSize(index) ? (
                        <>
                          <div className="flex w-full flex-wrap gap-4">
                            {quantityField}
                            {pieceField}
                            {pieceField && pieceMode === 'sheet'
                              ? sheetMeasure
                              : measureField}
                          </div>
                          {unitField}
                        </>
                      ) : !(fixedSize && itemUnitKind === 'UNITY') &&
                        showMeasure(index) ? (
                        // Item por medida (27/10/2026): a unidade comercial
                        // numa linha; quantidade, largura e altura na linha
                        // seguinte, sem quebra entre elas
                        <>
                          {unitField && (
                            <div className="flex w-full gap-4">{unitField}</div>
                          )}
                          {/* No celular a área total desce para a linha de
                              baixo: os quatro não cabem em 390 px */}
                          <div className="flex w-full flex-wrap gap-4 sm:flex-nowrap">
                            {quantityField}
                            {measureField}
                          </div>
                        </>
                      ) : items.fields.length > 1 ? (
                        // Várias partes: unidade, quantidade e os preços
                        // seguem na mesma linha
                        <>
                          {unitField}
                          {quantityField}
                        </>
                      ) : quantityOnTop ? null : (
                        <div className="flex w-full flex-wrap gap-4">
                          {unitField}
                          {quantityField}
                        </div>
                      )}
                      <PermissionGate permissions={['values:values:view']}>
                        <UnitCostInput
                          name={`items.${index}.unitCost`}
                          placeholder="0,00"
                          width="max-sm:basis-full flex-[1_0_130px]"
                          index={index}
                          disabled={!canEditValue}
                          // O mínimo do produto vale também na conta deste
                          // campo: é ela que fica no valor gravado
                          minimumQuantity={minimumRaw(index)}
                          onHasChanged={() => {
                            if (!canEditValue) return

                            const { total, measurementValue } =
                              calculateSalesValue(index)
                            setValue(`items.${index}.salePrice`, total)
                            setValue(
                              `items.${index}.measurementValue`,
                              measurementValue,
                            )
                          }}
                        />
                        <FormBrlInput<ProductsFormType>
                          disabled={!canEditValue}
                          name={`items.${index}.salePrice`}
                          label="Preço de venda"
                          placeholder="0,00"
                          startAdornment={<>R$</>}
                          width="max-sm:basis-full flex-[1_0_130px]"
                        />
                      </PermissionGate>
                      {index === 0 && usesCompositionPrice && (
                        <PermissionGate permissions={['values:values:view']}>
                          <p className="w-full text-xs text-gray">
                            Preço calculado pela composição para esta medida.
                          </p>
                        </PermissionGate>
                      )}
                      {belowMinimum(index) && (
                        <p
                          className="w-full text-xs text-error-600"
                          role="status"
                        >
                          {minimumNote(index)}
                        </p>
                      )}
                      {/* As faixas ficam atrás do (i) (Maicol, 20/12/2026): o
                          vendedor consulta o degrau seguinte sem a tabela
                          ficar à vista de quem está do outro lado da tela */}
                      {index === 0 && tiers.length > 0 && (
                        <div className="flex w-full items-center gap-1.5 text-xs text-gray">
                          Preço por quantidade
                          <InfoHint title="Preço por quantidade">
                            <p>
                              {itemVariationId
                                ? `Abaixo de ${Math.min(...tiers.map((tier) => tier.from))}: o valor de venda da variação.`
                                : `Abaixo de ${Math.min(...tiers.map((tier) => tier.from))}: o valor de venda do produto.`}
                            </p>
                            {[...tiers]
                              .sort((a, b) => a.from - b.from)
                              .map((tier) => (
                                <p
                                  key={tier.from}
                                  className={
                                    activeTier?.from === tier.from
                                      ? 'font-semibold'
                                      : undefined
                                  }
                                >
                                  {`A partir de ${tier.from}: ${formatCurrencyToBrl(tier.unitPrice)} por unidade de venda.`}
                                </p>
                              ))}
                          </InfoHint>
                        </div>
                      )}
                    </div>
                  )
                })}
                {/* As escolhas da composição do produto (IP-36), lidas da
                    API; a variação com composição própria troca o form */}
                {/* A contagem de folhas da gráfica rápida (12/11/2026),
                    com Papéis no plano */}
                {/* Com a composição aprovada o quadro Folhas continua, igual
                    ao do LITE (Maicol, 20/12/2026: "iguala") */}
                <FeatureGate features={[FEATURES.PRODUCTS.PAPER_REGISTER]}>
                  <PrintCountPanel
                    key={`${data?.id || product?.id}:print`}
                    productId={product?.id || data?.product?.originalProductId}
                    variationId={itemVariationId}
                    width={Number(watch('items.0.width') || 0)}
                    height={Number(watch('items.0.height') || 0)}
                    quantity={itemQuantity}
                    initialSpec={editMode ? (data?.printSpec ?? null) : null}
                    onChange={setPrintSpec}
                    adjustable={!byComposition}
                  />
                </FeatureGate>
                <FeatureGate features={[FEATURES.PRODUCTS.PRODUCT_COMPOSITION]}>
                  <div className="w-full empty:hidden">
                    {/* A composição em montagem não manda campos ao item
                        (IP-14 revisto): sem este aviso, os campos do
                        orçamento sumiam sem explicação (20/11/2026). Só
                        do PRO em diante: o LITE não tem a tela da
                        composição (30/11/2026) */}
                    {hasFeature(FEATURES.COSTS.COST_BASE) &&
                      product?.compositionStatus === 'DRAFT' && (
                        <p className="rounded-lg border border-warning-200 bg-warning-50 px-3 py-2 text-sm text-warning-700">
                          A composição deste produto ainda não foi aprovada: os
                          campos do orçamento e os opcionais aparecem aqui
                          depois de aprovada.{' '}
                          <a
                            href={`/configuracoes/produtos/${product.id}/composicao`}
                            target="_blank"
                            rel="noreferrer"
                            className="font-medium underline"
                          >
                            Abrir a composição
                          </a>
                        </p>
                      )}
                    <SaleCompositionFields
                      key={`${data?.id || product?.id}:${itemVariationId || ''}`}
                      productId={
                        product?.id || data?.product?.originalProductId
                      }
                      variationId={itemVariationId}
                      initial={
                        editMode
                          ? (data?.composition ?? savedComposition)
                          : undefined
                      }
                      measure={compositionMeasure}
                      onChange={setComposition}
                      hideSheetUsage={printItem}
                    />
                  </div>
                </FeatureGate>
                {/* O fornecedor do terceirizado (12/11/2026): com mais de
                    um no cadastro do produto, o vendedor escolhe de qual
                    compra; a conta a pagar sai com ele */}
                {product?.isOutsourced &&
                (product?.suppliers?.length ?? 0) > 1 ? (
                  <div className="w-full space-y-1.5">
                    <SelectBasic
                      name="outsourced-supplier"
                      label="Fornecedor"
                      labelSuffix={
                        <InfoHint title="Fornecedor do terceirizado">
                          <p>De quem a empresa compra este item.</p>
                          <p>
                            Quando a venda é aprovada, a conta a pagar sai para
                            este fornecedor. Depois disso ele não muda por aqui:
                            a mudança é feita na conta a pagar.
                          </p>
                        </InfoHint>
                      }
                      options={(product?.suppliers ?? []).map((supplier) => ({
                        value: supplier.id,
                        label: supplier.name,
                      }))}
                      value={
                        supplierId ??
                        (editMode ? data?.supplier?.id : undefined) ??
                        product?.suppliers?.[0]?.id ??
                        ''
                      }
                      onChange={(value) =>
                        value && setSupplierId(String(value))
                      }
                    />
                  </div>
                ) : null}
                {/* O período da locação (área 14), com a Locação no plano */}
                <FeatureGate features={[FEATURES.PRODUCTS.RENTAL]}>
                  <RentalPeriodPanel
                    key={`${data?.id || product?.id}:rental`}
                    productId={product?.id || data?.product?.originalProductId}
                    variationId={itemVariationId}
                    itemId={editMode ? data?.id : undefined}
                    initial={editMode ? (data?.rental ?? null) : null}
                    onChange={setRental}
                  />
                </FeatureGate>
                {/* O trabalho offset (área 8 §3.11): só no produto do tipo
                    Offset, com a Base de custos no plano */}
                {(product as { structure?: string } | undefined)?.structure ===
                  'OFFSET' && (
                  <FeatureGate features={[FEATURES.COSTS.COST_BASE]}>
                    <OffsetPlanPanel
                      key={`${data?.id || product?.id}:offset`}
                      productId={
                        product?.id || data?.product?.originalProductId
                      }
                      variationId={itemVariationId}
                      width={Number(watch('items.0.width') || 0)}
                      height={Number(watch('items.0.height') || 0)}
                      quantity={itemQuantity}
                      bleedMm={
                        (printSpec !== undefined
                          ? printSpec
                          : (savedPrintSpec as PrintSpec | null | undefined)
                        )?.bleedMm ?? null
                      }
                      initialSpec={
                        editMode
                          ? ((data?.printSpec as Partial<OffsetSpec>) ?? null)
                          : null
                      }
                      onChange={setOffsetSpec}
                      keepSavedPrice={editMode}
                      currentUnitCents={Number(watch('items.0.unitCost') || 0)}
                      onSuggestedPrice={(totalCents, quantity) => {
                        // Só no item simples por unidade: o valor por
                        // unidade é o total do trabalho pela tiragem
                        if ((watch('items') || []).length !== 1) return
                        if (itemUnitKind !== 'UNITY' || !(quantity > 0)) return
                        setValue('items.0.unitCost', totalCents / quantity)
                        const { total, measurementValue } =
                          calculateSalesValue(0)
                        setValue('items.0.salePrice', total)
                        setValue('items.0.measurementValue', measurementValue)
                      }}
                    />
                  </FeatureGate>
                )}
                <FormTextarea<ProductsFormType>
                  name="technicalDescription"
                  label="Descritivo técnico"
                  placeholder="Digite aqui"
                  disabled={!canEditDescription}
                />
                {/* O assistente escreve o descritivo do item (IA-5, seção 9):
                    a proposta volta no chat, para aplicar ou descartar */}
                {editMode && data?.id && canEditDescription && (
                  <AiContextButton
                    label="Escrever descritivo com IA"
                    message="Escreva o descritivo técnico deste item do orçamento."
                    context={{
                      quotationId: String(quotationId),
                      quotationItemId: data.id,
                    }}
                  />
                )}
              </div>
            </form>
          </Form>
        </DialogBody>
        {exceedsPriceLimit && priceLimit && (
          <p className="px-6 pb-2 text-sm text-error-600" role="alert">
            Com este preço, o desconto do orçamento fica em{' '}
            {priceLimit.percentage.toFixed(1)}% sobre o preço do cadastro, acima
            do limite do vendedor ({maxDiscount}%). Suba o preço para salvar.
          </p>
        )}
        {/* No celular: o valor final em cima e os botões embaixo, dividindo
            a largura (o valor ficava abaixo dos botões) */}
        <DialogFooter className="sm:justify-between max-sm:flex-col">
          <div className="flex flex-col max-sm:flex-row max-sm:items-baseline max-sm:gap-2">
            <PermissionGate permissions={['values:values:view']}>
              <strong className="font-semibold text-lg text-gray-900">
                R$ {parseCurrencyToBrl(calculateFinalValue())}
              </strong>
              <span className="font-medium text-gray-700 text-sm">
                Valor Final
              </span>
            </PermissionGate>
          </div>
          <div className="flex gap-4 max-sm:w-full max-sm:flex-wrap max-sm:gap-3 max-sm:[&>button]:flex-1">
            {process.env.NODE_ENV === 'development' && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  form.trigger()
                  console.info('Form values:', form.getValues())
                  console.info('Form errors:', form.formState.errors)
                }}
              >
                Teste
              </Button>
            )}
            {/* Ao adicionar, volta à lista para escolher outro produto */}
            {!editMode && (
              <Button
                type="button"
                variant="neutralOutline"
                LeftIcon={IconArrowLeft}
                onClick={() => {
                  reset()
                  openChangeModal(true, 'productsList')
                }}
              >
                Voltar
              </Button>
            )}
            <Button
              type="button"
              variant="neutralOutline"
              onClick={() => handleToggleModal(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              className="gap-2"
              form="new-product"
              RightIcon={IconCircleCheck}
              disabled={isLoading || exceedsPriceLimit || pricePending}
              isLoading={isSubmitting}
            >
              Salvar
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
