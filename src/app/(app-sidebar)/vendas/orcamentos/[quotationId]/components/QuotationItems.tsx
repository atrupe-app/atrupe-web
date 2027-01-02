// React
import { errorReason } from '@/lib/error-reason'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { PriceExplanationLink } from './PriceExplanationLink'
import { SheetCountBadges } from '@/components/common/SheetCountBadges'
import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { usePathname, useSearchParams } from 'next/navigation'

// UI
import {
  Card,
  CardTitle,
  CardFooter,
  CardHeader,
  CardContent,
} from '@/components/ui/card'
import { toast } from 'sonner'
import {
  Table,
  TableRow,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { TooltipProvider } from '@/components/ui/tooltip'

// Components
import { ValuesDialog } from './ItemActions/Values'
import { ItemNotesDialog } from './ItemActions/Notes'
import { ItemImageDialog } from './ItemActions/Image'
import { DeleteItemDialog } from './ItemActions/Delete'
import { FeaturedIcon } from '@/components/ui/featured-icon'
import { ActionButton } from '@/components/common/ActionButton'
import { PermissionGate } from '@/components/common/PermissionGate'
import { QuotationItemsModal } from '../../components/QuotationItems/QuotationItemsModal'
import { MaterialItemDialog } from '../../components/QuotationItems/MaterialItemDialog'
import { QuotationComposeModal } from '../../components/QuotationItems/QuotationComposeModal'
import { QuotationProdDetailModal } from '../../components/QuotationItems/QuotationProdDetailModal'
import { QuotationProItemModal } from '../../components/QuotationItems/QuotationProItemModal'

// Icons
import {
  IconSearch,
  IconCopy,
  IconCurrencyReal,
  IconLayoutGridAdd,
  IconChevronRight,
  IconPhoto,
  IconTrash,
  IconPencil,
  IconMessage,
  IconPlus,
  IconLayoutGrid,
  IconAlertTriangle,
} from '@tabler/icons-react'
import { ICON_SIZE } from '@/components/ui/icon'

// Type
import type {
  QuotationType,
  QuotationItemType,
  QuotationItemLineView,
} from '@/types/sales/quotation'

// Third-party
import { useMutation, useQueryClient } from '@tanstack/react-query'

// Libs
import { actionDisabled } from '@/lib/quotation'
import { cn, formatCurrencyToBrl } from '@/lib/utils'
import { useQuotation } from '@/contexts/quotationContext'
import { QUOTATION_DATA_QUERY_KEY } from './Quotation'
import {
  calculateTotalQuantity,
  calculateItemDisplayUnitValue,
  generateFormattedQuantityDetails,
  formatMeasureNumber,
} from '@/lib/quotation-display-utils'

// Actions
import { createItem, deleteItemNew } from '@/actions/_cruds'
import { removeItemLine } from '@/actions/quotation-lines'
import { AddToItem } from './AddToItem'
import {
  ComplementLineEdit,
  ItemComplements,
  useItemComplements,
} from './ItemComplements'
import { ItemLineEdit } from './ItemLineEdit'
import { SectorAddBar, type AddPick } from './SectorAddBar'
import { QuotationOutsourcedModal } from '../../components/QuotationItems/QuotationOutsourcedModal'
import { ItemStageLines } from './ItemStageLines'
import { CompositionReport, type ReportTarget } from './CompositionReport'
import type { ComposedItemSummary } from '../composicao/types'
import { draftHostOf } from '@/lib/composed-draft'
import { FeatureGate } from '@/components/common/FeatureGate'
import { FEATURES } from '@/consts/features'
import { useAlertDialog } from '@/store/useAlertDialog'
import { useInactiveQuotationItems } from '@/hooks/queries/useInactiveQuotationItems'

// As datas da locação são dias inteiros, gravados em UTC
const rentalDay = (value: string) => {
  const [year, month, day] = value.slice(0, 10).split('-')
  return `${day}/${month}/${year}`
}

// A unidade do material de venda direta, como a tela mostra
const MATERIAL_UNIT_LABEL: Record<string, string> = {
  HR: 'h',
  M2: 'm²',
  M: 'm',
  KM: 'km',
  UN: 'un',
  KG: 'kg',
  LT: 'l',
}

interface Props {
  data: QuotationType
}

// A medida do item, em metros, e a quantidade vendida: no produto de uma
// linha a quantidade fica na linha (500 cartões), e o item vale 1
const itemMeasure = (item: QuotationItemType) => {
  const parts = item.product?.compositions || []
  const single = parts.length === 1 ? parts[0] : null
  return {
    quantity: !parts[0]?.quantity
      ? item.product?.quantity || 1
      : parts.length > 1
        ? parts[0].quantity * (item.product?.quantity || 1)
        : parts[0].quantity,
    width: single?.width ? single.width / 1000 : 1,
    height: single?.height ? single.height / 1000 : 1,
  }
}

// O botão só aparece no item cujo produto tem complemento cadastrado
function ItemComplementsButton({
  productId,
  disabled,
  onClick,
}: {
  productId?: string | null
  disabled?: boolean
  onClick: () => void
}) {
  const { data = [] } = useItemComplements(productId)
  if (!data.some((complement) => complement.isActive)) return null
  return (
    <Button
      type="button"
      size="sm"
      variant="neutralOutline"
      LeftIcon={IconPlus}
      disabled={disabled}
      onClick={onClick}
    >
      Processos
    </Button>
  )
}

// As etiquetas da medida da linha ("2 un", "1,5 × 0,8 m", "3 m de
// perímetro"); as outras são o material escolhido na venda. Na dúvida, a
// etiqueta conta como escolha e o lápis aparece
const MEASURE_TAG =
  /^[\d.,]+ (?:× [\d.,]+ m|(?:un|m|m²|h|km|kg|l)(?: de perímetro)?)$/
const hasChoiceTag = (tags: string[] = []) =>
  tags.some((tag) => !MEASURE_TAG.test(tag))

export function QuotationItems({ data }: Props) {
  const [openDialog, setOpenDialog] = useState('')
  const [rowData, setRowData] = useState<QuotationItemType>()
  const [accordionValue, setAccordionValue] = useState<string[]>()

  const { openChangeModal, openAddInto, modalType } = useQuotation()
  // O "Por que este preço?" é do plano com a Base de custos (IA-4)
  const { hasFeature } = usePlanFeatures()
  // A janela nova do item e a edição dos processos são do PRO em diante
  // (Maicol, 02/01/2027): o START e o LITE seguem como estavam
  const proItem = hasFeature(FEATURES.COSTS.COST_BASE)
  const ItemModal = proItem ? QuotationProItemModal : QuotationProdDetailModal

  const status = data?.status

  // VR-4: a venda rápida chega aqui com ?adicionar=1 e o primeiro gesto da
  // venda é escolher o que está sendo vendido — o modal já vem aberto. O
  // parâmetro sai da URL para o modal não reabrir ao recarregar a página
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const shouldOpenAdd = searchParams?.get('adicionar') === '1'

  useEffect(() => {
    if (!shouldOpenAdd || actionDisabled('addItem', status)) return

    openChangeModal(true, 'productsList')
    // Tira o parâmetro sem navegar: o router.replace refazia a página, a tela
    // remontava com o contexto zerado e o modal fechava logo depois de abrir
    window.history.replaceState(window.history.state, '', pathname)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shouldOpenAdd, status])

  const queryClient = useQueryClient()

  // A composição que o vendedor escolheu em cada item (IP-36) vem no item
  // da API
  const [report, setReport] = useState<ReportTarget | null>(null)

  const compositionOf = (item: QuotationItemType) =>
    item.composition ?? undefined

  // Os itens montados na hora (ORC-11) chegam sem custo (ORC-7)
  const alertDialog = useAlertDialog()
  const [composeTarget, setComposeTarget] =
    useState<ComposedItemSummary | null>(null)
  const [materialTarget, setMaterialTarget] =
    useState<ComposedItemSummary | null>(null)
  const [outsourcedTarget, setOutsourcedTarget] = useState<string | null>(null)

  // Produto inativado depois de lançado (PAD-7): o item fica marcado, o bloco
  // avisa e a aprovação é travada até trocar ou retirar o item
  const { inactiveItems, isItemInactive } = useInactiveQuotationItems(data)
  // O material de venda direta vem da API (Fase 4.4) e aparece como os
  // itens montados: com a unidade e o preço do material
  const materialRows: ComposedItemSummary[] = (data?.quotationItems ?? [])
    .filter((item) => item.origin === 'MATERIAL')
    .map((item) => ({
      id: item.id,
      origin: 'MATERIAL',
      draftId: '',
      materialId: item.material?.id,
      variationId: item.material?.variationId ?? null,
      unit: MATERIAL_UNIT_LABEL[item.material?.unit ?? ''] ?? 'un',
      unitPrice: item.material?.unitPrice ?? item.unitValue,
      name: item.description,
      description: item.material?.sector
        ? `Material · ${item.material.sector}`
        : 'Material',
      quantity: item.product?.quantity || 1,
      width: 0,
      height: 0,
      stages: 0,
      sectors: item.material?.sector ? [item.material.sector] : [],
      price: item.finalValue,
      attention: false,
    }))
  // O item montado na hora vem da API (Fase 4.5): o editor abre o rascunho
  // dele; a medida vem em mm e a tela mostra em metros
  const composedRows: ComposedItemSummary[] = (data?.quotationItems ?? [])
    .filter((item) => item.origin === 'COMPOSED')
    .map((item) => ({
      id: item.id,
      origin: 'COMPOSED',
      draftId: item.draft ? draftHostOf(String(data?.id), item.draft.id) : '',
      name: item.description,
      description: item.technicalDescription || '',
      quantity: item.product?.quantity || 1,
      // Sem medida no rascunho, 0: a linha mostra "-" em vez de 1 × 1 m
      width: (item.draft?.width ?? 0) / 1000,
      height: (item.draft?.height ?? 0) / 1000,
      stages: item.draft?.stages ?? 0,
      sectors: [],
      price: item.finalValue,
      attention: !!item.attention,
    }))
  // O serviço terceirizado lançado como item (T-6): nome, fornecedor e o
  // valor na linha avulsa; sem medida. O lápis abre a mesma janela do lançar
  const outsourcedRows: ComposedItemSummary[] = (data?.quotationItems ?? [])
    .filter((item) => item.origin === 'OUTSOURCED')
    .map((item) => ({
      id: item.id,
      origin: 'OUTSOURCED',
      draftId: '',
      name: item.description,
      description: item.lines?.[0]?.sector || 'Terceirizado',
      quantity: item.product?.quantity || 1,
      width: 0,
      height: 0,
      stages: 0,
      sectors: [],
      price: item.linesTotal ?? item.finalValue,
      attention: false,
    }))
  const composed = [...materialRows, ...composedRows, ...outsourcedRows]

  // O que foi acrescentado dentro de cada item (ORC-5): vem no item, do
  // detalhe do orçamento, sem custo (ORC-7)
  const linesOf = (item: QuotationItemType) => item.lines ?? []
  // O que está sendo acrescentado e em qual item: o clique na barra de
  // setores (item 5) diz o modo e o setor
  const [addingTo, setAddingTo] = useState<{
    itemId: string
    pick: AddPick
  } | null>(null)
  // O processo ou produto lançado no item que está sendo alterado
  const [editingLine, setEditingLine] = useState<{
    itemId: string
    productId: string | null
    line: QuotationItemLineView
  } | null>(null)
  const removeLine = (item: QuotationItemType, lineId: string, name: string) =>
    alertDialog.open({
      title: `Retirar ${name}?`,
      description: `Sai de ${item.description}.`,
      confirmLabel: 'Retirar',
      cancelLabel: 'Cancelar',
      confirmVariant: 'error',
      onConfirm: async () => {
        const res = await removeItemLine({
          quotationId: String(data?.id),
          itemId: item.id,
          lineId,
        })
        if (!res.success) throw new Error(res.message)
        // O valor do item e o total do orçamento voltam refeitos
        queryClient.invalidateQueries({ queryKey: [QUOTATION_DATA_QUERY_KEY] })
      },
      toastMsg: { success: 'Retirado do item', error: 'Erro ao retirar' },
    })

  const removeComposed = (item: ComposedItemSummary) =>
    alertDialog.open({
      title: `Excluir ${item.name}?`,
      description:
        'O item sai do orçamento. Esta ação não poderá ser desfeita.',
      confirmLabel: 'Excluir',
      cancelLabel: 'Cancelar',
      confirmVariant: 'error',
      onConfirm: async () => {
        // Sai pela rota do item do orçamento
        const res = await deleteItemNew({
          route: `/sale/quotation/remove-product/${item.id}`,
        })
        if (!res.success) throw new Error(res.message)
        queryClient.invalidateQueries({ queryKey: [QUOTATION_DATA_QUERY_KEY] })
      },
      toastMsg: { success: 'Item excluído', error: 'Erro ao excluir o item' },
    })

  // A API guarda as medidas em milímetros; o relatório calcula em metros
  const reportTarget = (item: QuotationItemType): ReportTarget => {
    const first = item.product?.compositions?.[0]
    return {
      id: item.id,
      name: item.description,
      productId: item.product?.originalProductId,
      quantity: item.product?.quantity || 1,
      width: first?.width ? first.width / 1000 : 1,
      height: first?.height ? first.height / 1000 : 1,
      variation: item.variation?.name ?? null,
      variationId: item.variation?.id ?? null,
      composition: compositionOf(item),
    }
  }

  const mutationDuplicate = useMutation({
    mutationFn: (id: string) =>
      createItem({
        route: 'quotationRoute',
        customPath: `/duplicate-product/${id}`,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUOTATION_DATA_QUERY_KEY] })
    },
  })

  const handleDuplicateItem = async (item: QuotationItemType) => {
    try {
      await mutationDuplicate.mutateAsync(item.id)
      toast.success('Item duplicado')
    } catch (error) {
      toast.error(errorReason(error, 'Erro ao duplicar item'))
    }
  }

  // O material, o item montado e o terceirizado vão com os itens montados,
  // abaixo; aqui ficariam em dobro (o terceirizado aparecia duas vezes)
  const items = data?.quotationItems?.filter(
    (item) =>
      item.origin !== 'MATERIAL' &&
      item.origin !== 'COMPOSED' &&
      item.origin !== 'OUTSOURCED',
  )
  // A coluna da miniatura só existe quando algum item tem foto
  const anyItemImage = (items || []).some((item) => !!item.image?.url)

  // Os complementos do item (Maicol, 20/12/2026): ao concluir o item, a tela
  // abre sozinha quando o produto dele tem complemento. A janela do item
  // avisa qual produto acabou de entrar; o item novo é o que não estava aqui
  const [complementsOf, setComplementsOf] = useState<string | null>(null)
  const [awaiting, setAwaiting] = useState<{
    productId: string
    before: string[]
  } | null>(null)
  const itemIds = useRef<string[]>([])
  itemIds.current = (data?.quotationItems ?? []).map((item) => item.id)
  // O "Terceirizado" da janela, com item de destino, abre o terceirizado
  // avulso dentro do item
  useEffect(() => {
    const onLoose = (event: Event) => {
      const itemId = (event as CustomEvent<{ itemId?: string }>).detail?.itemId
      if (itemId) setAddingTo({ itemId, pick: { mode: 'loose' } })
    }
    window.addEventListener('atrupe:add-loose-into', onLoose)
    return () => window.removeEventListener('atrupe:add-loose-into', onLoose)
  }, [])
  useEffect(() => {
    const onAdded = (event: Event) => {
      const productId = (event as CustomEvent<{ productId?: string }>).detail
        ?.productId
      if (productId) setAwaiting({ productId, before: itemIds.current })
    }
    window.addEventListener('atrupe:item-added', onAdded)
    return () => window.removeEventListener('atrupe:item-added', onAdded)
  }, [])
  useEffect(() => {
    if (!awaiting) return
    const fresh = (data?.quotationItems ?? []).find(
      (item) =>
        !awaiting.before.includes(item.id) &&
        item.product?.originalProductId === awaiting.productId,
    )
    if (!fresh) return
    setAwaiting(null)
    setComplementsOf(fresh.id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.quotationItems, awaiting])
  const complementsItem = complementsOf
    ? (data?.quotationItems ?? []).find((item) => item.id === complementsOf)
    : undefined

  return (
    <>
      <Card className="w-full">
        <CardHeader>
          <div className="flex gap-3 items-center">
            <FeaturedIcon tone="neutral" Icon={IconLayoutGrid} />
            <CardTitle>Itens</CardTitle>
            <Badge variant="neutralLight" className="mt-1">
              {(items?.length || 0) + composed.length}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="pb-0">
          {inactiveItems.length > 0 && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-3 rounded-lg border border-warning-300 bg-warning-50 px-4 py-3 text-sm text-warning-700"
            >
              <IconAlertTriangle
                aria-hidden
                size={ICON_SIZE.md}
                className="mt-0.5 shrink-0"
              />
              <div>
                <p className="font-medium">
                  {inactiveItems.length === 1
                    ? 'Um item tem produto inativado'
                    : `${inactiveItems.length} itens têm produto inativado`}
                  . O orçamento não pode ser aprovado até o item ser trocado ou
                  retirado.
                </p>
                <p className="text-warning-600">
                  {inactiveItems.map((item) => item.description).join(' · ')}
                </p>
              </div>
            </div>
          )}
          {items?.length || composed.length ? (
            <>
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    {/* No celular (390 px) ficam a referência, com a medida e
                        o valor embaixo, e as ações; as outras colunas voltam
                        a partir de 640 px */}
                    <TableHead className="sm:min-w-[300px]">
                      Referência
                    </TableHead>
                    <TableHead className="max-sm:hidden">Qtd. Item</TableHead>
                    <TableHead className="max-sm:hidden">
                      Detalhamento
                    </TableHead>
                    <TableHead className="max-sm:hidden">Qtd. Total</TableHead>
                    <PermissionGate permissions={['values:values:view']}>
                      <TableHead className="max-sm:hidden">Valor un.</TableHead>
                      <TableHead className="max-sm:hidden">Desconto</TableHead>
                      <TableHead className="max-sm:hidden">
                        Valor final
                      </TableHead>
                    </PermissionGate>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                {/* Todo item abre (05/10/2026, levantamento do legado):
                      fechado, a linha tem só editar, valores e excluir;
                      aberto, mostra as partes com o valor de cada uma, as
                      escolhas da venda e as ações de apoio (observações,
                      imagem, duplicar) */}
                {items?.map((item, index) => {
                  const key = item?.id + index
                  const open = !!accordionValue?.includes(key)
                  const parts = item.product?.compositions || []
                  const single = parts.length === 1 ? parts[0] : null
                  const chosen = compositionOf(item)
                  const added = linesOf(item)
                  // As linhas somam no valor do item, por fora do desconto
                  const addedTotal =
                    item.linesTotal ??
                    added.reduce((sum, line) => sum + (line.price ?? 0), 0)
                  // O acréscimo tem campo próprio (ALT-25); o desconto
                  // negativo antigo ainda aparece como acréscimo
                  const addition = item?.addition || 0
                  const discount = Math.max(
                    0,
                    item?.totalValue + addition + addedTotal - item?.finalValue,
                  )
                  // O valor agregado fica embutido no valor do item e só
                  // aparece na tela interna
                  const surcharge = Math.max(
                    addition,
                    item?.finalValue - item?.totalValue - addedTotal,
                  )
                  const toggle = () =>
                    setAccordionValue((current = []) =>
                      current.includes(key)
                        ? current.filter((value) => value !== key)
                        : [...current, key],
                    )

                  return (
                    <TableBody key={key} className="[&_tr:last-child]:border-b">
                      <TableRow
                        className={cn(open ? 'bg-gray-50' : 'border-b')}
                      >
                        <TableCell className="py-4 text-sm font-medium">
                          <button
                            type="button"
                            onClick={toggle}
                            aria-expanded={open}
                            className="flex items-center gap-3 text-left"
                          >
                            <IconChevronRight
                              size={ICON_SIZE.md}
                              className={cn(
                                'shrink-0 text-gray transition-transform duration-normal ease-easy-ease-max',
                                open && 'rotate-90',
                              )}
                              aria-hidden="true"
                            />
                            {/* A miniatura da foto do item, como no legado
                                (Maicol, 30/12/2026). Só quando algum item
                                do orçamento tem foto; o que não tem leva um
                                quadro vazio, para os nomes ficarem alinhados.
                                No formato 4:3, o mesmo da foto do cadastro */}
                            {anyItemImage &&
                              (item.image?.url ? (
                                <Image
                                  src={item.image.url}
                                  alt=""
                                  width={43}
                                  height={32}
                                  unoptimized
                                  className="aspect-[4/3] h-8 w-auto shrink-0 rounded border border-gray-200 object-cover"
                                />
                              ) : (
                                <span
                                  aria-hidden="true"
                                  className="grid aspect-[4/3] h-8 shrink-0 place-items-center rounded border border-gray-200 bg-gray-50 text-gray-300"
                                >
                                  <IconPhoto size={ICON_SIZE.sm} />
                                </span>
                              ))}
                            <span>{item?.description || '-'}</span>
                            {/* Marca discreta do produto terceirizado (T-3) */}
                            {item.product?.isOutsourced ? (
                              <Badge status variant="warningLight">
                                {item.supplier?.name
                                  ? `Terceirizado · ${item.supplier.name}`
                                  : 'Terceirizado'}
                              </Badge>
                            ) : null}
                            {isItemInactive(item) && (
                              <Badge status variant="warningLight">
                                Produto inativo
                              </Badge>
                            )}
                            {/* O aviso de composição em montagem ("Custo não
                                conferido") saiu do orçamento (Maicol,
                                30/12/2026): é assunto do cadastro do produto,
                                não de quem vende */}
                            {item?.notes ? (
                              <IconMessage
                                size={ICON_SIZE.sm}
                                className="shrink-0 text-warning-600"
                                aria-label="Tem observações"
                              />
                            ) : null}
                          </button>
                          {/* No celular, o que as colunas escondidas diziam */}
                          <p className="mt-1 pl-8 text-xs font-normal text-gray sm:hidden">
                            {single
                              ? generateFormattedQuantityDetails(single)
                              : `${parts.length} partes`}
                            <PermissionGate
                              permissions={['values:values:view']}
                            >
                              <span className="block font-medium text-gray-800">
                                {formatCurrencyToBrl(item?.finalValue)}
                              </span>
                            </PermissionGate>
                          </p>
                        </TableCell>
                        <TableCell className="py-4 text-sm text-gray max-sm:hidden">
                          {item.product?.quantity || 1}
                        </TableCell>
                        <TableCell className="py-4 text-sm text-gray max-sm:hidden">
                          {single
                            ? generateFormattedQuantityDetails(single)
                            : `${parts.length} partes`}
                        </TableCell>
                        <TableCell className="py-4 text-sm text-gray text-nowrap max-sm:hidden">
                          {single
                            ? calculateTotalQuantity(
                                item.product.quantity,
                                single,
                              ).formatted
                            : `${item?.product?.quantity || 1} un`}
                        </TableCell>
                        <PermissionGate permissions={['values:values:view']}>
                          <TableCell className="py-4 text-sm text-gray max-sm:hidden">
                            {/* A primeira linha fala do todo (Maicol,
                                29/12/2026): o valor unitário leva junto o
                                que foi acrescentado dentro do item; o
                                detalhe fica ao abrir o item */}
                            {formatCurrencyToBrl(
                              single
                                ? calculateItemDisplayUnitValue(
                                    {
                                      ...item,
                                      totalValue:
                                        (item?.totalValue || 0) + addedTotal,
                                    },
                                    single,
                                  )
                                : ((item?.totalValue || 0) + addedTotal) /
                                    (item?.product?.quantity || 1),
                            )}
                          </TableCell>
                          <TableCell className="py-4 text-warning-600 text-nowrap max-sm:hidden">
                            {discount > 0 && (
                              <span className="block">
                                -{formatCurrencyToBrl(discount)}
                              </span>
                            )}
                            {surcharge > 0 && (
                              <span
                                className="block text-success-700"
                                title="Valor agregado: diferença para mais sobre o preço base"
                              >
                                +{formatCurrencyToBrl(surcharge)}
                              </span>
                            )}
                            {!discount && !surcharge && '-'}
                          </TableCell>
                          <TableCell className="py-4 text-sm text-gray max-sm:hidden">
                            {formatCurrencyToBrl(item?.finalValue)}
                          </TableCell>
                        </PermissionGate>
                        <TableCell className="py-4">
                          <div className="flex justify-end gap-1">
                            <TooltipProvider>
                              {/* Acrescentar outro produto ou serviço dentro
                                  do item, à vista na linha (Maicol,
                                  21/12/2026, "por enquanto"): a mesma janela
                                  do "Adicionar item", só que o escolhido
                                  entra neste item. Em todos os planos,
                                  o START inclusive (Maicol, 21/12/2026) */}
                              <PermissionGate
                                permissions={['sale:quotation:edit']}
                              >
                                <ActionButton
                                  Icon={IconLayoutGridAdd}
                                  tooltip="Adicionar produto ou serviço dentro deste item"
                                  onClick={() => {
                                    setAccordionValue((current = []) =>
                                      current.includes(key)
                                        ? current
                                        : [...current, key],
                                    )
                                    openAddInto({
                                      id: item.id,
                                      name: item.description,
                                    })
                                  }}
                                  disabled={actionDisabled('edit', status)}
                                />
                              </PermissionGate>
                              <PermissionGate
                                permissions={['sale:quotation:edit']}
                              >
                                <ActionButton
                                  Icon={IconPencil}
                                  tooltip="Editar item"
                                  onClick={() => {
                                    setRowData(item)
                                    openChangeModal(true, 'productDetailEdit')
                                  }}
                                  disabled={actionDisabled('edit', status)}
                                />
                              </PermissionGate>
                              <PermissionGate
                                permissions={[
                                  'sale:quotation:edit',
                                  'values:values:view',
                                ]}
                                requireAll
                              >
                                <ActionButton
                                  Icon={IconCurrencyReal}
                                  tooltip="Valores, desconto e acréscimo"
                                  onClick={() => {
                                    setOpenDialog('values')
                                    setRowData(item)
                                  }}
                                  disabled={actionDisabled('values', status)}
                                />
                              </PermissionGate>
                              {/* Observações, imagem e duplicar na barra do
                                  item, como ícones (Maicol, 26/12/2026) */}
                              <PermissionGate
                                permissions={['sale:quotation:edit']}
                              >
                                <ActionButton
                                  Icon={IconMessage}
                                  tooltip="Observações"
                                  onClick={() => {
                                    setOpenDialog('notes')
                                    setRowData(item)
                                  }}
                                  disabled={actionDisabled('notes', status)}
                                />
                              </PermissionGate>
                              <PermissionGate
                                permissions={['sale:quotation:edit']}
                              >
                                <ActionButton
                                  Icon={IconPhoto}
                                  tooltip="Imagem"
                                  onClick={() => {
                                    setOpenDialog('image')
                                    setRowData(item)
                                  }}
                                  disabled={actionDisabled('image', status)}
                                />
                              </PermissionGate>
                              <PermissionGate
                                permissions={['sale:quotation:create']}
                              >
                                <ActionButton
                                  Icon={IconCopy}
                                  tooltip="Duplicar"
                                  onClick={() => handleDuplicateItem(item)}
                                  disabled={actionDisabled('duplicate', status)}
                                />
                              </PermissionGate>
                              <PermissionGate
                                permissions={['sale:quotation:edit']}
                              >
                                <ActionButton
                                  Icon={IconTrash}
                                  variant="errorGhost"
                                  tooltip="Excluir item"
                                  onClick={() => {
                                    setOpenDialog('delete')
                                    setRowData(item)
                                  }}
                                  disabled={actionDisabled('delete', status)}
                                />
                              </PermissionGate>
                            </TooltipProvider>
                          </div>
                        </TableCell>
                      </TableRow>

                      {open && (
                        <TableRow className="bg-gray-50 hover:bg-gray-50">
                          <TableCell
                            colSpan={8}
                            className="px-3 pb-5 pt-3 sm:px-6"
                          >
                            {/* O item abre revelando o que tem dentro, com
                                12 px de respiro da linha do item e entre os
                                blocos */}
                            <div className="ml-2 animate-reveal space-y-4 border-l-2 border-gray-200 pl-5">
                              {/* As partes do item, no formato do legado:
                                    nome · dados informados · valor */}
                              <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white">
                                {parts.map((part) => (
                                  <li
                                    key={part.id}
                                    className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-sm"
                                  >
                                    <span className="font-medium text-gray-800">
                                      {part.name}
                                    </span>
                                    <span className="text-gray">
                                      {generateFormattedQuantityDetails(part)}
                                    </span>
                                    <span className="text-gray">
                                      {
                                        calculateTotalQuantity(
                                          item.product.quantity,
                                          part,
                                        ).formatted
                                      }
                                    </span>
                                    <PermissionGate
                                      permissions={['values:values:view']}
                                    >
                                      <span className="ml-auto font-medium text-gray-800">
                                        {formatCurrencyToBrl(part.totalValue)}
                                      </span>
                                    </PermissionGate>
                                  </li>
                                ))}
                                {added.map((line) => (
                                  <li
                                    key={line.id}
                                    className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-sm"
                                  >
                                    <Badge
                                      variant={
                                        line.kind === 'LOOSE'
                                          ? 'warningLight'
                                          : line.kind === 'PART'
                                            ? 'successLight'
                                            : 'blueLight'
                                      }
                                    >
                                      {line.kind === 'LOOSE'
                                        ? 'Terceirizado'
                                        : line.product?.isComplement
                                          ? 'Processo'
                                          : line.kind === 'PART'
                                            ? 'Produto'
                                            : line.sector || 'Processo'}
                                    </Badge>
                                    <span className="font-medium text-gray-800">
                                      {line.name}
                                    </span>
                                    {line.tags.map((tag) => (
                                      <span key={tag} className="text-gray">
                                        {tag}
                                      </span>
                                    ))}
                                    {/* Se a linha acompanha a medida do item
                                        ou tem medida própria (05/10/2026):
                                        decide o que é recalculado ao mudar
                                        o item */}
                                    {line.followsBase !== undefined &&
                                      line.followsBase !== null && (
                                        <span
                                          className="text-xs text-gray"
                                          title={
                                            line.followsBase
                                              ? 'Recalculada quando a medida do item muda'
                                              : 'Fica como está quando a medida do item muda'
                                          }
                                        >
                                          {line.followsBase
                                            ? 'acompanha a base'
                                            : 'medida própria'}
                                        </span>
                                      )}
                                    <PermissionGate
                                      permissions={['values:values:view']}
                                    >
                                      <span className="ml-auto font-medium text-gray-800">
                                        {formatCurrencyToBrl(line.price ?? 0)}
                                      </span>
                                    </PermissionGate>
                                    <PermissionGate
                                      permissions={['sale:quotation:edit']}
                                    >
                                      <TooltipProvider>
                                        {/* No PRO, altera-se o que foi
                                            informado no processo: o
                                            material escolhido e a medida
                                            própria. O que vem do item não.
                                            No LITE, só a quantidade do que
                                            não acompanha o item
                                            (20/12/2026) */}
                                        {(proItem
                                          ? line.kind !== 'LOOSE' &&
                                            (line.followsBase !== true ||
                                              hasChoiceTag(line.tags))
                                          : line.product?.isComplement &&
                                            line.followsBase !== true &&
                                            item.product
                                              ?.originalProductId) && (
                                          <ActionButton
                                            Icon={IconPencil}
                                            variant="ghost"
                                            size="iconSm"
                                            tooltip={
                                              proItem
                                                ? `Editar ${line.name}`
                                                : `Alterar a quantidade de ${line.name}`
                                            }
                                            onClick={() =>
                                              setEditingLine({
                                                itemId: item.id,
                                                productId:
                                                  item.product
                                                    ?.originalProductId ?? null,
                                                line,
                                              })
                                            }
                                            disabled={actionDisabled(
                                              'edit',
                                              status,
                                            )}
                                          />
                                        )}
                                        <ActionButton
                                          Icon={IconTrash}
                                          variant="errorGhost"
                                          size="iconSm"
                                          tooltip={`Retirar ${line.name}`}
                                          onClick={() =>
                                            removeLine(item, line.id, line.name)
                                          }
                                          disabled={actionDisabled(
                                            'edit',
                                            status,
                                          )}
                                        />
                                      </TooltipProvider>
                                    </PermissionGate>
                                  </li>
                                ))}
                              </ul>

                              {/* Uma linha por etapa da composição, como no
                                  legado (rodada de 24/11/2026, item 5) */}
                              {/* Sem composição, o relatório volta vazio
                                  e nada aparece. A rota é do recurso de
                                  composição (LITE em diante): sem ele, cada
                                  item aberto voltava 403 (02/12/2026) */}
                              {item.product?.originalProductId &&
                              hasFeature(
                                FEATURES.PRODUCTS.PRODUCT_COMPOSITION,
                              ) ? (
                                <ItemStageLines
                                  target={reportTarget(item)}
                                  price={
                                    (item.finalValue || 0) -
                                    (item.linesTotal || 0)
                                  }
                                />
                              ) : null}

                              {addingTo?.itemId === item.id && (
                                <AddToItem
                                  // Outro botão da barra recomeça o acréscimo
                                  key={JSON.stringify(addingTo.pick)}
                                  initialMode={addingTo.pick.mode}
                                  initialSector={
                                    addingTo.pick.mode === 'process'
                                      ? addingTo.pick.sector
                                      : undefined
                                  }
                                  quotationId={String(data?.id)}
                                  itemId={item.id}
                                  itemName={item.description}
                                  measure={{
                                    // A quantidade vendida: no produto de
                                    // uma linha ela fica na linha (500
                                    // cartões), e o item vale 1
                                    quantity: !parts[0]?.quantity
                                      ? item.product?.quantity || 1
                                      : parts.length > 1
                                        ? parts[0].quantity *
                                          (item.product?.quantity || 1)
                                        : parts[0].quantity,
                                    width: single?.width
                                      ? single.width / 1000
                                      : 1,
                                    height: single?.height
                                      ? single.height / 1000
                                      : 1,
                                  }}
                                  onClose={() => setAddingTo(null)}
                                />
                              )}

                              {/* As folhas da gráfica rápida (12/11/2026) */}
                              <SheetCountBadges counts={item.sheetCounts} />

                              {/* O período da locação (área 14) */}
                              {item.rental ? (
                                <p className="text-sm text-gray-700">
                                  {item.rental.start && item.rental.end ? (
                                    <>
                                      Locação de {rentalDay(item.rental.start)}{' '}
                                      a {rentalDay(item.rental.end)}
                                    </>
                                  ) : (
                                    <span className="text-warning-700">
                                      Locação sem data de início: abra o item e
                                      informe o período.
                                    </span>
                                  )}
                                </p>
                              ) : null}

                              {/* Explicar o preço (IA-4): complementar, num
                                  link pequeno, só no item da composição */}
                              {chosen &&
                              hasFeature(FEATURES.COSTS.COST_BASE) ? (
                                <PriceExplanationLink itemId={item.id} />
                              ) : null}

                              {chosen ? (
                                <div className="flex flex-wrap items-center gap-2">
                                  {(chosen.summary || []).map((entry) => (
                                    <Badge key={entry} variant="neutralLight">
                                      {entry}
                                    </Badge>
                                  ))}
                                  <FeatureGate
                                    features={[
                                      FEATURES.PRODUCTS.PRODUCT_COMPOSITION,
                                      FEATURES.SALES.OUTSOURCED_ITEM,
                                    ]}
                                  >
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="link"
                                      LeftIcon={IconSearch}
                                      onClick={() =>
                                        setReport(reportTarget(item))
                                      }
                                    >
                                      Ver a composição completa
                                    </Button>
                                  </FeatureGate>
                                </div>
                              ) : null}

                              {item?.notes ? (
                                <p className="text-sm text-gray-700">
                                  <span className="font-medium">
                                    Observações:
                                  </span>{' '}
                                  {item.notes}
                                </p>
                              ) : null}

                              {/* Acrescentar processo, item pronto ou
                                  terceirizado dentro do item (ORC-5), com um
                                  clique por setor, sempre à vista, como no
                                  legado (rodada de 24/11/2026, item 5) */}
                              <FeatureGate
                                features={[
                                  FEATURES.PRODUCTS.PRODUCT_COMPOSITION,
                                ]}
                              >
                                <PermissionGate
                                  permissions={['sale:quotation:edit']}
                                >
                                  <SectorAddBar
                                    active={
                                      addingTo?.itemId === item.id
                                        ? addingTo.pick
                                        : null
                                    }
                                    disabled={actionDisabled('edit', status)}
                                    onPick={(pick) =>
                                      setAddingTo({ itemId: item.id, pick })
                                    }
                                  />
                                </PermissionGate>
                              </FeatureGate>

                              <div className="flex flex-wrap gap-2">
                                <PermissionGate
                                  permissions={['sale:quotation:edit']}
                                >
                                  <ItemComplementsButton
                                    productId={item.product?.originalProductId}
                                    disabled={actionDisabled('edit', status)}
                                    onClick={() => setComplementsOf(item.id)}
                                  />
                                </PermissionGate>
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  )
                })}

                {/* Os itens montados na hora (ORC-11). O tipo fica
                      discreto, como marcação (ORC-3); sem etapa, "Exige
                      atenção" (MS-12) */}
                {composed.map((item) => (
                  <TableBody
                    key={item.id}
                    className="[&_tr:last-child]:border-b"
                  >
                    <TableRow className="border-b">
                      <TableCell className="py-6 text-sm font-medium sm:pl-14">
                        <div className="flex flex-wrap items-center gap-2">
                          <span>{item.name}</span>
                          {item.origin === 'MATERIAL' ? (
                            <Badge variant="warningLight">Material</Badge>
                          ) : item.origin === 'OUTSOURCED' ? (
                            <Badge variant="warningLight">Terceirizado</Badge>
                          ) : (
                            <Badge variant="blueLight">Composição</Badge>
                          )}
                          {item.attention && (
                            <Badge status variant="warningLight">
                              Exige atenção
                            </Badge>
                          )}
                        </div>
                        <p className="mt-1 text-xs font-normal text-gray">
                          {item.attention
                            ? 'Sem nenhuma etapa. O orçamento segue, mas monte as etapas depois para ter custo e produção.'
                            : item.description ||
                              [
                                `${item.stages} ${item.stages === 1 ? 'etapa' : 'etapas'}`,
                                item.sectors.join(', '),
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                        </p>
                        <p className="mt-1 text-xs font-normal text-gray sm:hidden">
                          {item.quantity} {item.unit || 'un'}
                          {item.width && item.height
                            ? ` · ${formatMeasureNumber(item.width)} × ${formatMeasureNumber(item.height)} m`
                            : ''}
                          <PermissionGate permissions={['values:values:view']}>
                            <span className="block font-medium text-gray-800">
                              {formatCurrencyToBrl(item.price)}
                            </span>
                          </PermissionGate>
                        </p>
                      </TableCell>
                      <TableCell className="py-4 text-sm text-gray max-sm:hidden">
                        {item.quantity}
                      </TableCell>
                      <TableCell className="py-4 text-sm text-gray max-sm:hidden">
                        {item.width && item.height
                          ? `${formatMeasureNumber(item.width)} × ${formatMeasureNumber(item.height)} m`
                          : '-'}
                      </TableCell>
                      <TableCell className="py-4 text-sm text-gray text-nowrap max-sm:hidden">
                        {item.quantity} {item.unit || 'un'}
                      </TableCell>
                      <PermissionGate permissions={['values:values:view']}>
                        <TableCell className="py-4 text-sm text-gray max-sm:hidden">
                          {formatCurrencyToBrl(
                            item.unitPrice ??
                              Math.round(item.price / (item.quantity || 1)),
                          )}
                        </TableCell>
                        <TableCell className="text-warning-600 text-nowrap py-4 max-sm:hidden">
                          -
                        </TableCell>
                        <TableCell className="py-4 text-sm text-gray max-sm:hidden">
                          {formatCurrencyToBrl(item.price)}
                        </TableCell>
                      </PermissionGate>
                      <TableCell className="py-4">
                        <div className="flex justify-end gap-1">
                          <TooltipProvider>
                            <PermissionGate
                              permissions={['sale:quotation:edit']}
                            >
                              <ActionButton
                                Icon={IconPencil}
                                tooltip="Editar item"
                                onClick={() => {
                                  if (item.origin === 'OUTSOURCED') {
                                    setOutsourcedTarget(item.id)
                                    openChangeModal(true, 'outsourcedItem')
                                    return
                                  }
                                  if (item.origin === 'MATERIAL') {
                                    setMaterialTarget(item)
                                    openChangeModal(true, 'materialItem')
                                    return
                                  }
                                  setComposeTarget(item)
                                  openChangeModal(true, 'composeItem')
                                }}
                                disabled={actionDisabled('edit', status)}
                              />
                            </PermissionGate>
                            {/* Os mesmos valores, desconto e acréscimo do item
                                do catálogo: o diálogo trabalha sobre o item da
                                API, que é o mesmo registro */}
                            <PermissionGate
                              permissions={[
                                'sale:quotation:edit',
                                'values:values:view',
                              ]}
                              requireAll
                            >
                              <ActionButton
                                Icon={IconCurrencyReal}
                                tooltip="Valores, desconto e acréscimo"
                                onClick={() => {
                                  const apiItem = data?.quotationItems?.find(
                                    (quotationItem) =>
                                      quotationItem.id === item.id,
                                  )
                                  if (!apiItem) return
                                  setRowData(apiItem)
                                  setOpenDialog('values')
                                }}
                                disabled={actionDisabled('values', status)}
                              />
                            </PermissionGate>
                            <PermissionGate
                              permissions={['sale:quotation:edit']}
                            >
                              <ActionButton
                                Icon={IconTrash}
                                variant="errorGhost"
                                tooltip="Excluir item"
                                onClick={() => removeComposed(item)}
                                disabled={actionDisabled('delete', status)}
                              />
                            </PermissionGate>
                          </TooltipProvider>
                        </div>
                      </TableCell>
                    </TableRow>
                  </TableBody>
                ))}
              </Table>

              {/* Modal de ações do item */}
              <ItemNotesDialog
                open={openDialog === 'notes'}
                setOpen={setOpenDialog}
                quotationData={data}
                rowData={rowData}
              />
              <ItemImageDialog
                open={openDialog === 'image'}
                setOpen={setOpenDialog}
                quotationData={data}
                rowData={rowData}
              />
              <ValuesDialog
                open={openDialog === 'values'}
                setOpen={setOpenDialog}
                quotationData={data}
                rowData={rowData}
              />
              <DeleteItemDialog
                open={openDialog === 'delete'}
                setOpen={setOpenDialog}
                quotationData={data}
                rowData={rowData}
              />
            </>
          ) : (
            <Separator />
          )}
        </CardContent>
        <CardFooter className="justify-center p-0">
          <PermissionGate permissions={['sale:quotation:edit']}>
            <Button
              type="button"
              variant="none"
              className="flex justify-center items-center h-full w-full gap-2.5 py-3 disabled:bg-transparent disabled:opacity-50"
              onClick={() => openChangeModal(true, 'productsList')}
              disabled={actionDisabled('addItem', status)}
            >
              <FeaturedIcon
                tone={actionDisabled('addItem', status) ? 'neutral' : 'brand'}
                Icon={IconLayoutGridAdd}
                size="md"
                className="size-9"
              />
              <p className="text-sm text-gray-600 font-medium">
                Adicionar item
              </p>
            </Button>
          </PermissionGate>
        </CardFooter>
      </Card>
      {/* Modal de adicionar item: busca primeiro, setores como filtro (ORC-1) */}
      <QuotationItemsModal open={modalType === 'productsList'} />
      {/* O material de venda direta (ORG-1): criar e editar a quantidade */}
      <MaterialItemDialog
        open={modalType === 'materialItem'}
        quotationId={String(data?.id)}
        editing={materialTarget}
        onClose={() => {
          openChangeModal(false)
          setMaterialTarget(null)
        }}
      />
      {complementsItem?.product?.originalProductId && (
        <ItemComplements
          open
          onClose={() => setComplementsOf(null)}
          quotationId={String(data?.id)}
          itemId={complementsItem.id}
          itemName={complementsItem.description}
          productId={complementsItem.product.originalProductId}
          measure={itemMeasure(complementsItem)}
          addedNames={linesOf(complementsItem).map((line) => line.name)}
          lines={proItem ? linesOf(complementsItem) : undefined}
        />
      )}
      {editingLine && !proItem && (
        <ComplementLineEdit
          line={editingLine.line}
          onClose={() => setEditingLine(null)}
          quotationId={String(data?.id)}
          itemId={editingLine.itemId}
          productId={String(editingLine.productId)}
        />
      )}
      {editingLine && proItem && (
        <ItemLineEdit
          key={editingLine.line.id}
          line={editingLine.line}
          onClose={() => setEditingLine(null)}
          quotationId={String(data?.id)}
          itemId={editingLine.itemId}
          productId={editingLine.productId}
        />
      )}
      <ItemModal open={modalType === 'productDetail'} />
      <ItemModal
        open={modalType === 'productDetailEdit'}
        editMode={true}
        data={rowData}
        composition={rowData ? compositionOf(rowData) : undefined}
      />
      {/* O item montado na hora (ORC-11): criar e editar com o mesmo modal */}
      <QuotationComposeModal
        open={modalType === 'composeItem'}
        quotationId={String(data?.id)}
        editing={composeTarget}
        onClose={() => {
          openChangeModal(false)
          setComposeTarget(null)
        }}
      />
      {/* O serviço terceirizado como item (T-6) */}
      <QuotationOutsourcedModal
        open={modalType === 'outsourcedItem'}
        quotationId={String(data?.id)}
        itemId={outsourcedTarget}
        onClose={() => {
          openChangeModal(false)
          setOutsourcedTarget(null)
        }}
      />
      <CompositionReport item={report} onOpenChange={() => setReport(null)} />
    </>
  )
}
