'use client'

// React
import { InfoHint } from '@/components/common/InfoHint'
import React, { useEffect, useRef, useState } from 'react'
import { AiContextButton } from '@/components/ai/AiContextButton'

// UI
import {
  AllowEditValueHint,
  AllowEditDescriptionHint,
} from '@/components/common/RiskHint'
import {
  Dialog,
  DialogTitle,
  DialogFooter,
  DialogHeader,
  DialogContent,
  DialogDescription,
  DialogBody,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import { Form } from '@/components/ui/form'
import { Button } from '@/components/ui/button'
import { FeaturedIcon } from '@/components/ui/featured-icon'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'

// Components
import { ProductVariations } from './ProductVariations'
import { ProductComplements } from './ProductComplements'
import { PrintTableDialog } from './PrintTableDialog'
import { SHOW_CHARGE_STAGES } from '@/consts/chargeStages'
import { PieceSizeField, pieceSizeBody, type PieceSize } from './PieceSizeField'
import { ProductPrintSettings } from './ProductPrintSettings'
import {
  ProductRentalSettings,
  type PendingRental,
} from './ProductRentalSettings'
import { AssemblyEditor } from '../[id]/composicao/components/AssemblyEditor'
import { SellByCompositionSwitch } from '../[id]/composicao/components/SellByCompositionSwitch'
import {
  AssemblySaleOptions,
  type AssemblySaleValues,
} from '../[id]/composicao/components/AssemblySaleOptions'
import { updateAssembly } from '@/actions/assembly'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useCompositionSale } from './useCompositionSale'
import { TooltipProvider } from '@/components/ui/tooltip'
import { FormInput } from '@/components/common/form/FormInput'
import { FormSwitch } from '@/components/common/form/FormSwitch'
import { PermissionGate } from '@/components/common/PermissionGate'
import { FormTextarea } from '@/components/common/form/FormTextarea'
import { CheckboxBasic } from '@/components/common/form/FormCheckbox'
import { FormImageUploadBigSmall } from '@/components/common/form/global-inputs/FormImageUploadBigSmall'
import { FormBrlInput } from '@/components/common/form/FormBrlInput'
import { SelectSectorField } from '@/components/common/form/global-inputs/SectorSelectField'
import { UnitSectorField } from './UnitSectorField'
import { NO_SECTOR, unitSectorOf } from './unitSectors'
import { UnitOfMeasureField } from '@/components/common/form/global-inputs/UnitOfMeasureField'
import { MeasurementInput } from '@/components/common/form/global-inputs/products/MeasurementInput'
import {
  UnitCostInput,
  convertRawToUnitCost,
  convertUnitCostToRaw,
} from '@/components/common/form/global-inputs/products/UnitCostInput'
import { SelectProductGroupWithSectorField } from '@/components/common/form/global-inputs/ProductGroupWithSectorSelectField'
import { ProductFiscalTab } from './ProductFiscalData/ProductFiscalTab'
import { InactivateProductDialog } from './InactivateProductDialog'
import { OutsourcedProductFields } from './OutsourcedProductFields'
import { ProductStructureField } from './ProductStructureField'
import { NewGroupInline } from './NewGroupInline'
import { PriceTableButton } from './PriceTableButton'
import { PriceTableDialog } from './PriceTableDialog'
import {
  getProductVariations,
  saveProductVariations,
} from '@/actions/product-variations'
import { ProductionStagesSection } from './ProductionStagesSection'
import { ProductFormAccordion } from './ProductFormAccordion'
import { saveRentalSettings } from '@/actions/rental'
import type { UnitKind } from '../[id]/composicao/assembly'
import { unitSymbol } from '../[id]/composicao/assembly'

// Form
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useFieldArray } from 'react-hook-form'
import {
  defaultNewProductValues,
  NewProductsFormType,
  newProductsSchema,
  type ProductStructure,
} from './schema'
import {
  productFiscalDataSchema,
  type ProductFiscalDataFormType,
  defaultFiscalDataValues,
} from './ProductFiscalData/schema'

// Icons
import {
  IconPackage,
  IconPlus,
  IconTable,
  IconTruckDelivery,
  IconCircleCheck,
  IconPencil,
  IconReceiptTax,
  IconHierarchy2,
  IconCalculator,
  IconTrash,
} from '@tabler/icons-react'
import { ICON_SIZE } from '@/components/ui/icon'

// Action
import {
  createItemNew,
  getItemOld,
  getItem,
  updateItemNew,
  getData,
  getDataOld,
} from '@/actions/_cruds'

// Hooks
import { useSector } from '@/hooks/queries/useSector'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { FEATURES } from '@/consts/features'
import { cn } from '@/lib/utils'
import { useQuery, useQueryClient } from '@tanstack/react-query'

// O código sugerido pelo nome (18/11/2026): 5 letras, como os produtos
// que vêm cadastrados (ADBLK). Duas da primeira palavra e três da segunda,
// sem acento nem palavras curtas ("de", "com"); com uma palavra só, as
// cinco primeiras. "Lona impressa com bainha e ilhós" → LOIMP
const CODE_STOP = new Set([
  'de',
  'da',
  'do',
  'das',
  'dos',
  'com',
  'e',
  'em',
  'para',
  'a',
  'o',
  'sem',
])
export function suggestProductCode(name: string) {
  const words = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, ' ')
    .split(/\s+/)
    .filter((word) => word && !CODE_STOP.has(word.toLowerCase()))
  if (!words.length) return ''
  const [first, second] = words
  const code = second ? first.slice(0, 2) + second.slice(0, 3) : first
  return code.slice(0, 5)
}

export type ProductTab = 'general' | 'composition' | 'simulation' | 'fiscal'

interface Props {
  editMode?: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
  productId?: string
  // Aba em que o diálogo abre: depois de criar o produto no PRO ele reabre
  // direto na composição (CP-16: o produto nasce e então ganha composição)
  initialTab?: ProductTab
  // Valores já preenchidos ao criar (o nome e o descritivo de um item da
  // biblioteca de produtos, 03/10/2026)
  initialValues?: Partial<NewProductsFormType>
  // O que fazer depois de criar: 'table' abre o produto na tabela de valores
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onSuccess?: (product: any, intent?: 'table' | 'compose') => void
  // Na edição, a tabela de valores já abre (o produto acabou de ser criado
  // pelo botão do preço por quantidade)
  autoOpenTable?: boolean
}

const defaultItemFields = [
  {
    name: '',
    unitKind: '',
    unitCost: 0,
    salePrice: 0,
  },
]

async function handleGetProduct(productId: string) {
  if (!productId) return
  const product = await getItemOld({
    route: 'productRoute',
    id: productId ?? '',
  })
  return product
}

async function fetchFiscalData(productId: string) {
  try {
    const response = await getData({ route: `/fiscal/product/${productId}` })
    if (response.success && response.data) return response.data
    return null
  } catch {
    return null
  }
}

function NewProductModal({
  editMode,
  productId,
  open,
  onOpenChange,
  initialTab = 'general',
  initialValues,
  onSuccess,
  autoOpenTable,
}: Props) {
  const queryClient = useQueryClient()
  const {
    canManageProducts,
    canManageProductionStages,
    hasFiscalModule,
    hasFeature,
  } = usePlanFeatures()
  const { data: sectors } = useSector({ isProductionStage: true })
  // Os setores que são etapa de produção: o setor da etapa de cobrança
  // precisa ser um deles (área 9 §4.16)
  const productionSectorIds = new Set(
    (sectors ?? []).filter((sector) => sector.isActive).map((s) => s.id),
  )

  const [insertAnother, setInsertAnother] = useState(false)
  // O botão do preço por quantidade do produto novo (Maicol, 20/12/2026): salva e
  // reabre o produto na tabela, sem a pessoa ter de abrir de novo
  const afterSave = useRef<'table' | null>(null)
  const [activeTab, setActiveTab] = useState<ProductTab>(initialTab)
  // Inativar com "onde é usado" (PAD-7, 05/10/2026): o diálogo lista os
  // produtos em que este é parte e os orçamentos abertos que o têm
  const [inactivateOpen, setInactivateOpen] = useState(false)
  // Variações e faixas digitadas no cadastro novo, gravadas depois que o
  // produto existe (27/10/2026)
  const [pendingVariations, setPendingVariations] = useState<
    { name: string; unitPrice: number | null }[]
  >([])
  // A locação preenchida no cadastro novo, gravada depois que o produto
  // existe (Lista Lite 30/11/2026, item 3)
  const [pendingRental, setPendingRental] = useState<PendingRental | null>(null)
  // Cada cadastro novo começa com o bloco da locação vazio
  const [rentalRound, setRentalRound] = useState(0)
  // Quem salvou pelo botão do preço por quantidade volta com a sanfona aberta
  const [advancedSaleOpen, setAdvancedSaleOpen] = useState(!!autoOpenTable)
  // A tabela de preços da gráfica abre numa janela (20/12/2026)
  // Quem salvou pelo botão Tabelar valores volta com a tabela aberta
  const [printTableOpen, setPrintTableOpen] = useState(!!autoOpenTable)
  // Quantas combinações de papel e cor já têm preço: muda o botão da tabela
  const [pricedCombos, setPricedCombos] = useState(0)
  // O tamanho da peça do produto de gráfica rápida no LITE (20/12/2026):
  // folha inteira, medida fixa ou medida informada a cada pedido
  const [pieceSize, setPieceSize] = useState<PieceSize>({
    mode: 'sheet',
    width: '',
    height: '',
  })
  // No produto novo o código é uma sugestão (30/11/2026): acompanha o nome
  // até a pessoa digitar o dela
  const [ownCode, setOwnCode] = useState(false)

  const canAddComposition = canManageProducts()
  const canShowProductionStages = canManageProductionStages()
  const showFiscalTab = hasFiscalModule()
  // A composição é recurso do cadastro do produto, não tela à parte (CP-17):
  // do PRO em diante o diálogo ganha a aba, e o fluxo de etapas (FL-1) toma o
  // lugar da lista simples de etapas do LITE (ET-1). A composição lê a
  // API (contrato, módulo 1, parte A)
  const showCompositionTab = hasFeature(FEATURES.COSTS.COST_BASE)
  // Variações, faixas de quantidade e quantidade mínima são do LITE em
  // diante (chave product_composition; decisão de 27/10/2026). As variações
  // simples e as faixas ficam aqui; com a composição (PRO), elas vivem na
  // aba Composição. A quantidade mínima fica no produto em todos os planos a
  // partir do LITE: no PRO ela é a base mínima dos materiais da composição
  const hasLiteProducts = hasFeature(FEATURES.PRODUCTS.PRODUCT_COMPOSITION)
  const showVariations = hasLiteProducts && !showCompositionTab
  const showMinQuantity = hasLiteProducts

  // No PRO, o produto com combinações de papel e cores é vendido pela tabela
  // de valores: o preço único do cadastro não é o que a venda usa
  const [priceTableOpen, setPriceTableOpen] = useState(false)
  const { data: variationsOfProduct } = useQuery({
    enabled: open && editMode && !!productId && showCompositionTab,
    queryKey: ['product-variations', productId],
    queryFn: () => getProductVariations({ productId: productId! }),
  })
  const soldByTable =
    showCompositionTab &&
    (variationsOfProduct?.data || []).some(
      (variation) => variation.paper?.id && variation.colors,
    )

  useEffect(() => {
    if (open) setActiveTab(initialTab)
  }, [open, initialTab])
  // O editor da composição só é montado quando a pessoa abre uma das abas dele
  const [editorOpened, setEditorOpened] = useState(false)
  useEffect(() => {
    if (!open) setEditorOpened(false)
    else if (activeTab === 'composition' || activeTab === 'simulation')
      setEditorOpened(true)
  }, [open, activeTab])

  const { data: product, isLoading } = useQuery({
    staleTime: Infinity,
    queryKey: ['product', productId],
    queryFn: () => handleGetProduct(productId ?? ''),
    enabled: !!productId,
  })

  // Fiscal data form — independent form instance
  const fiscalForm = useForm<ProductFiscalDataFormType>({
    resolver: zodResolver(productFiscalDataSchema),
    defaultValues: defaultFiscalDataValues,
  })

  // O que a empresa faz: a Gráfica offset libera o tipo Offset
  const { data: businessLines } = useQuery({
    queryKey: ['company-business-lines'],
    queryFn: async () => {
      const res = await getItem({ route: '/company/business-lines' })
      return res.success ? (res.data as { worksWithOffset?: boolean }) : null
    },
  })
  const { data: existingFiscalData } = useQuery({
    queryKey: ['product-fiscal-data', productId],
    queryFn: () => fetchFiscalData(productId ?? ''),
    enabled: !!productId && open && showFiscalTab,
  })

  // Load fiscal data into fiscal form
  useEffect(() => {
    if (existingFiscalData) {
      fiscalForm.reset({
        productCode: existingFiscalData.productCode || '',
        commercialUnit: existingFiscalData.commercialUnit || 'UN',
        ncm: existingFiscalData.ncm || '',
        cean: existingFiscalData.cean || '',
        icmsOrigin: existingFiscalData.icmsOrigin || '0',
        icmsCst: existingFiscalData.icmsCst || '102',
        icmsRate: existingFiscalData.icmsRate || undefined,
        icmsCreditRate: existingFiscalData.icmsCreditRate || undefined,
        icmsBaseModality: existingFiscalData.icmsBaseModality || '3',
        icmsStMva: existingFiscalData.icmsStMva ?? undefined,
        icmsStReducao: existingFiscalData.icmsStReducao ?? undefined,
        icmsStRate: existingFiscalData.icmsStRate ?? undefined,
        fcpRate: existingFiscalData.fcpRate ?? undefined,
        fcpStRate: existingFiscalData.fcpStRate ?? undefined,
        pisCst: existingFiscalData.pisCst || '07',
        pisRate: existingFiscalData.pisRate || undefined,
        cofinsCst: existingFiscalData.cofinsCst || '07',
        cofinsRate: existingFiscalData.cofinsRate || undefined,
        ipiFramework: existingFiscalData.ipiFramework || '0',
        ipiCst: existingFiscalData.ipiCst || '',
        ipiRate: existingFiscalData.ipiRate || undefined,
        cfopInState: existingFiscalData.cfopInState || '5102',
        cfopOutState: existingFiscalData.cfopOutState || '6102',
        cfopExport: existingFiscalData.cfopExport || '7102',
      })
    } else if (!productId) {
      fiscalForm.reset(defaultFiscalDataValues)
    }
  }, [existingFiscalData, productId, fiscalForm])

  const isActive = product?.isActive ?? true
  // A estrutura gravada (EP-1). Produto de antes dela: o terceirizado é
  // Terceirizado e o resto, Padrão (a API já classifica na migração)
  const savedStructure: ProductStructure =
    product?.structure ?? (product?.isOutsourced ? 'OUTSOURCED' : 'STANDARD')

  // Filtrar etapas de produção para manter apenas as dos setores ativos, preservando isActive
  const getFilteredProductionStages = () => {
    if (!editMode || !product?.productionStages || !sectors) return []

    const activeSectors = sectors.filter((sector) => sector.isActive)

    // Filtrar apenas etapas que correspondem aos setores ativos e enriquecer com dados atuais do setor
    return product.productionStages
      .filter((stage: { id: string; isActive: boolean }) => {
        const sector = activeSectors.find((s) => s.id === stage.id)
        return !!sector
      })
      .map((stage: { id: string; isActive: boolean }) => {
        const sector = activeSectors.find((s) => s.id === stage.id)
        return {
          id: stage.id,
          name: sector?.name || '',
          icon: sector?.icon || '',
          isActive: stage.isActive, // Preservar o isActive original
        }
      })
  }

  const form = useForm<NewProductsFormType>({
    resolver: zodResolver(newProductsSchema),
    // mode: 'onChange',
    values: !editMode
      ? { ...defaultNewProductValues, ...initialValues }
      : {
          ...product,
          // O custo do fornecedor vem na base da API (por mm², mm…) e a
          // tela mostra por m², metro… (T-5)
          structure: savedStructure,
          outsourcedCost: product?.outsourcedCost
            ? convertRawToUnitCost(
                product?.items?.[0]?.unitKind || 'UNITY',
                product.outsourcedCost,
              )
            : null,
          suppliers: product?.suppliers ?? [],
          supplierPick: null,
          minQuantity: product?.minQuantity ?? null,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          items: product?.items?.map((item: any) => ({
            ...item,
            unitCost: item.unitCost,
            salePrice: item.salePrice,
          })),
          productionStages: getFilteredProductionStages(),
        },
  })

  const items = useFieldArray({
    control: form.control,
    name: 'items',
  })

  const { handleSubmit, control, reset, watch, setError } = form

  // As configurações do produto abrem pela estrutura (EP-1, 18/11/2026):
  // papel, sangria e folhas de acerto são do impresso em folha e do offset.
  // Com a composição aprovada (PRO), a contagem de folhas vem da linha de
  // papel dela, e a sangria e as folhas de acerto do produto não valem
  // (18/11/2026): o cartão sai
  useEffect(() => {
    if (!open) return
    const first = (
      product as { items?: { width?: number; height?: number }[] } | undefined
    )?.items?.[0]
    const fixed = Number(first?.width) > 0 && Number(first?.height) > 0
    const free = !!(product as { freePieceSize?: boolean } | undefined)
      ?.freePieceSize
    setPieceSize({
      mode: editMode && (fixed || free) ? 'custom' : 'sheet',
      width: editMode && fixed ? String(first?.width).replace('.', ',') : '',
      height: editMode && fixed ? String(first?.height).replace('.', ',') : '',
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, product?.id])
  const structure = watch('structure') || 'STANDARD'
  const isOutsourced = structure === 'OUTSOURCED'
  // O preço por quantidade fica nas configurações avançadas. No PRO as
  // faixas vivem na aba Composição, mas o terceirizado é comprado pronto e
  // também tem preço por quantidade (Maicol, 21/12/2026): para ele ficam aqui
  const showPriceTiers =
    hasLiteProducts && (!showCompositionTab || isOutsourced)
  // No PRO o tipo Gráfica é o impresso da aba Composição (Maicol,
  // 19/12/2026): papéis, cores e o padrão da gráfica ficam lá, e o bloco de
  // sangria e folhas de acerto do produto não aparece
  const passesSheetPrinting =
    (structure === 'SHEET' || structure === 'OFFSET') &&
    product?.compositionStatus !== 'RELEASED' &&
    !(structure === 'SHEET' && hasFeature(FEATURES.COSTS.COST_BASE))
  const hasPaperRegister = hasFeature(FEATURES.PRODUCTS.PAPER_REGISTER)
  // Configurações avançadas de venda (16/11/2026): variações, quantidade
  // mínima, preço por quantidade e a impressão em folha, numa sanfona
  // fechada. O terceirizado saiu dela: abre pela estrutura
  const showSheetPrinting = hasPaperRegister && passesSheetPrinting
  // A locação (área 14, 28/11/2026): do LITE em diante, com a locação ligada
  // em O que a empresa faz. Fica fora da sanfona: o período é o que define o
  // produto de locação
  const hasRental = hasFeature(FEATURES.PRODUCTS.RENTAL)
  const showRental = hasRental && structure === 'RENTAL'
  // No PRO o produto de gráfica rápida continua com o que o LITE tem
  // (Maicol, 20/12/2026: "manter o que construímos aqui e agregar os
  // recursos do PRO"): a escolha de formatos, cores e papéis, a tabela de
  // preços e o tamanho da peça. A composição entra a mais, na aba dela
  const printTable =
    hasLiteProducts && hasPaperRegister && structure === 'SHEET'
  const showVariationsBlock = showVariations || printTable
  // No LITE, o Produto de gráfica vende só pela tabela: sem unidade comercial
  // nem preço único na tela, e sempre por unidade
  const tableOnlyPrice = printTable && !showCompositionTab
  // Do PRO em diante, primeiro a composição e depois o preço (Maicol,
  // 31/12/2026): o produto novo não pergunta a unidade comercial nem o valor.
  // Com o custo montado, os dois são definidos no bloco Venda, abaixo da
  // composição. A gráfica, a locação e o terceirizado têm o preço próprio
  const composeFirst =
    showCompositionTab && !editMode && (!structure || structure === 'STANDARD')
  useEffect(() => {
    if (!open || !(tableOnlyPrice || composeFirst)) return
    if (form.getValues('items.0.unitKind') !== 'UNITY') {
      form.setValue('items.0.unitKind', 'UNITY', { shouldValidate: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, tableOnlyPrice, composeFirst])
  // A quantidade mínima (27/10/2026), na unidade do produto, do LITE em
  // diante: abaixo dela o item é cobrado pelo mínimo (0,5 m² a R$ 100 o m² =
  // R$ 50). No PRO é também a base mínima dos materiais
  const minQuantityField = (
    <FormInput
      name="minQuantity"
      label={`Quantidade mínima (${
        unitSymbol[(watch('items.0.unitKind') as UnitKind) || 'UNITY'] || 'un'
      })`}
      labelSuffix={
        <InfoHint title="Quantidade mínima">
          <p>
            O menor tamanho que a empresa cobra por este produto, mesmo que o
            pedido seja menor.
          </p>
          <p>
            <MinimumExample
              unitKind={(watch('items.0.unitKind') as UnitKind) || 'UNITY'}
            />
          </p>
        </InfoHint>
      }
      type="number"
      step="0.001"
      width="flex-[1_0_160px]"
    />
  )
  // Do LITE em diante o descritivo técnico fecha o cadastro (Maicol,
  // 02/01/2027); no START continua antes das chaves, como estava
  const lateDescription = showCompositionTab || hasLiteProducts
  const description = (
    <>
      <FormTextarea
        name="technicalDescription"
        label="Descritivo técnico"
        placeholder="Digite aqui."
      />
      {/* O assistente escreve o descritivo do produto já cadastrado (IA-5,
          seção 9) */}
      {productId && (
        <AiContextButton
          label="Escrever descritivo com IA"
          message="Escreva o descritivo técnico deste produto."
          context={{ productId }}
        />
      )}
    </>
  )
  const editSwitches = (
    <div className="flex gap-6">
      <div className="flex items-center gap-1.5">
        <FormSwitch name="allowEditValues" label="Permitir editar valor" />
        <AllowEditValueHint />
      </div>
      <div className="flex items-center gap-1.5">
        <FormSwitch
          name="allowEditDescription"
          label="Permitir editar descrição"
        />
        <AllowEditDescriptionHint />
      </div>
    </div>
  )
  // A forma de venda do produto composto (Maicol, 02/01/2027): preço tabelado
  // ou pela composição, escolhida aqui, onde estão a unidade e o preço
  const compositionSale = useCompositionSale({
    form,
    product,
    productId: productId ?? '',
    enabled:
      open &&
      !!editMode &&
      !!productId &&
      showCompositionTab &&
      structure === 'STANDARD',
  })
  // Do PRO em diante, no produto Padrão já cadastrado, a unidade e o preço
  // ficam só na aba Composição, no bloco Venda, abaixo do que foi montado:
  // primeiro se define a composição, depois se acertam os valores (Maicol,
  // 02/01/2027). Vendendo pela composição, a unidade e o preço não são
  // pedidos: a unidade gravada continua valendo para a medida do orçamento
  const saleInComposition =
    showCompositionTab &&
    !!editMode &&
    !!productId &&
    structure === 'STANDARD' &&
    items?.fields?.length === 1
  // A medida no orçamento e o renomear das etapas, que ficavam só na página
  // da composição: só o que foi mudado, gravado pelo Salvar da janela
  const [saleOptions, setSaleOptions] = useState<AssemblySaleValues>({})
  useEffect(() => {
    setSaleOptions({})
  }, [open, productId])
  const hasSaleBlock = showCompositionTab && !!editMode && !!productId
  const saleFields =
    items?.fields?.length === 1 ? (
      <>
        {/* Primeira linha: Seletor de unidade comercial e valor unitário */}
        {/* No Produto de gráfica do LITE o preço vem da
                              tabela e a venda é por unidade: a linha do
                              preço único não aparece (Maicol, 20/12/2026) */}
        <div
          className={
            tableOnlyPrice || composeFirst
              ? 'hidden'
              : saleInComposition
                ? 'flex w-full flex-wrap gap-4'
                : 'flex flex-[3_0_380px] flex-wrap gap-4'
          }
        >
          {compositionSale.available && (
            <SellByCompositionSwitch
              name="product-price-mode"
              className="flex-[1_0_250px] pt-1"
              byComposition={compositionSale.byComposition}
              disabled={!compositionSale.canPick}
              note={composeFirst ? undefined : compositionSale.note}
              onChange={compositionSale.pick}
            />
          )}
          {!compositionSale.byComposition && (
            <>
              <UnitOfMeasureField
                name="items.0.unitKind"
                requiredMark
                width="flex-[1_0_225px]"
              />
              {soldByTable ? (
                // O impresso do PRO é vendido pela tabela de
                // valores (18/12/2026): no lugar do preço
                // único, o aviso e o atalho para a tabela
                <div className="flex flex-[1_0_140px] flex-col">
                  <p className="mb-2 text-sm font-medium">Preço de venda</p>
                  {/* Um botão só, com o nome do que abre
                                    (Maicol, 18/12/2026) */}
                  <Button
                    type="button"
                    variant="neutralOutline"
                    LeftIcon={IconTable}
                    className="w-full justify-center"
                    onClick={() => setPriceTableOpen(true)}
                  >
                    Tabela de valores
                  </Button>
                </div>
              ) : (
                <UnitCostInput
                  name="items.0.unitCost"
                  width="flex-[1_0_140px]"
                  index={0}
                />
              )}
            </>
          )}
        </div>
        {soldByTable && productId && (
          <PriceTableDialog
            open={priceTableOpen}
            onOpenChange={setPriceTableOpen}
            productId={productId}
            productName={watch('name') || ''}
            basePriceCents={Math.round(
              convertRawToUnitCost(
                watch('items.0.unitKind') || 'UNITY',
                Number(watch('items.0.unitCost')) || 0,
              ),
            )}
          />
        )}
        {/* Seção "Padrão de medidas do produto" */}
        {!composeFirst &&
          !compositionSale.byComposition &&
          watch('items.0.unitKind') &&
          watch('items.0.unitKind') !== 'UNITY' && (
            <div className="w-full">
              <div className="mb-2 flex items-center gap-1.5">
                <h4 className="type-card-title">
                  Padrão de medidas do produto
                </h4>
                <InfoHint title="Padrão de medidas do produto">
                  <p>
                    Informe a medida com que este produto costuma ser vendido: o
                    tempo, a largura e a altura, o comprimento, o peso, conforme
                    a unidade comercial.
                  </p>
                  <p>
                    O orçamento já abre com essa medida, e o vendedor muda
                    quando o pedido for diferente.
                  </p>
                  <p>
                    O valor ao lado serve para você conferir o preço do produto
                    nessa medida.
                  </p>
                </InfoHint>
              </div>
              <div className="flex flex-wrap gap-3 p-6 bg-blue-light-50 rounded-xl border border-blue-light-300">
                <MeasurementInput
                  control={control}
                  index={0}
                  unitKind={watch('items.0.unitKind')}
                />
                <FormBrlInput
                  name={`items.0.salePrice`}
                  label="Valor"
                  startAdornment={<>R$</>}
                  width="flex-[1_0_140px]"
                  disabled
                />
              </div>
            </div>
          )}
      </>
    ) : null
  const showAdvancedSale =
    items?.fields?.length === 1 &&
    ((showVariationsBlock && !printTable) ||
      showMinQuantity ||
      showSheetPrinting)
  useEffect(() => {
    if (!open) setAdvancedSaleOpen(false)
  }, [open])

  useEffect(() => {
    if (editMode) return
    form.setValue('categoryId', '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watch('sectorId')])

  if (editMode && isLoading) return <></>

  function handleToggleModal() {
    handleCleanForm()
    setActiveTab('general')
    onOpenChange(false)
  }

  function handleCleanForm() {
    reset(defaultNewProductValues)
    setOwnCode(false)
    setPendingVariations([])
    setPendingRental(null)
    setRentalRound((round) => round + 1)
    items.replace(defaultItemFields)
    fiscalForm.reset(defaultFiscalDataValues)
  }

  // O código é único na empresa, inclusive entre os inativos, que a lista
  // esconde: a API só diz "código já existe", e quem cadastrava não achava o
  // produto que o usa (Lite 4, terceirizado, 29/10/2026)
  const codeOwner = async (code: string) => {
    for (const status of ['ACTIVE', 'INACTIVE']) {
      const res = await getDataOld({
        route: 'productRoute',
        filters: { search: code, status, limit: '20' },
      })
      const owner = (
        (res?.data ?? []) as { name: string; code: string }[]
      ).find((item) => item.code?.toUpperCase() === code.toUpperCase())
      if (owner) return { name: owner.name, inactive: status === 'INACTIVE' }
    }
    return null
  }

  // O código nasce do nome no produto novo (18/11/2026): a pessoa não
  // precisa inventar um, e pode trocar antes de salvar (30/11/2026). O
  // sugerido que já existir (inclusive em produto inativo) ganha um número
  // no fim; o que a pessoa digitou vai como está, e o repetido volta com o
  // aviso de qual produto usa o código
  const uniqueCode = async (base: string) => {
    let candidate = base
    for (let n = 2; n < 50 && (await codeOwner(candidate)); n++) {
      candidate = `${base}${n}`
    }
    return candidate
  }

  const onSubmit = async (data: NewProductsFormType) => {
    if (!editMode) {
      const code = ownCode
        ? data.code
        : await uniqueCode(data.code || suggestProductCode(data.name))
      if (code !== data.code) form.setValue('code', code)
      data = { ...data, code }
    }
    // O Produto de gráfica novo precisa de pelo menos um papel com uma
    // cor marcada (Maicol, 20/12/2026): sem isso ele nasce sem nada a vender
    if (!editMode && printTable && !pendingVariations.length) {
      afterSave.current = null
      toast.error(
        'Marque pelo menos um papel e uma cor em Papéis e cores antes de salvar.',
      )
      return
    }
    // Produto terceirizado (T-5): fornecedor e custo são obrigatórios
    const outsourced = data.structure === 'OUTSOURCED'
    if (outsourced) {
      if (!data.suppliers?.length) {
        toast.error('Informe pelo menos um fornecedor do terceirizado')
        return
      }
      if (!(Number(data.outsourcedCost) > 0)) {
        toast.error('Informe o custo do fornecedor')
        return
      }
    }
    // Quantidade mínima só quando preenchida (no cadastro novo): a API sem
    // o patch 13 recusa campo desconhecido
    const minimums: { minQuantity?: number | null } = {}
    if (Number(data.minQuantity) > 0) {
      minimums.minQuantity = Number(data.minQuantity)
    } else if (editMode) {
      minimums.minQuantity = null
    }
    // A estrutura manda (EP-3): fora do terceirizado, fornecedor e custo
    // não vão no corpo, e a API os guarda para quando ele voltar
    const outsourcedBlock = outsourced
      ? {
          outsourcedCost: convertUnitCostToRaw(
            data.items?.[0]?.unitKind || 'UNITY',
            Number(data.outsourcedCost) || 0,
          ),
          supplierIds: (data.suppliers || []).map((supplier) => supplier.id),
        }
      : {}
    // O tamanho da peça do impresso do LITE vai na primeira unidade de venda
    const piece =
      data.structure === 'SHEET' &&
      hasFeature(FEATURES.PRODUCTS.PRODUCT_COMPOSITION) &&
      hasFeature(FEATURES.PRODUCTS.PAPER_REGISTER)
        ? pieceSizeBody(pieceSize)
        : null
    const body = {
      structure: data.structure || 'STANDARD',
      ...(piece ? { freePieceSize: piece.freePieceSize } : {}),
      isOutsourced: outsourced,
      ...outsourcedBlock,
      name: data.name,
      code: data.code,
      categoryId: data.categoryId,
      sectorId: data.sectorId,
      technicalDescription: data?.technicalDescription ?? '',
      allowEditValues: data.allowEditValues,
      allowEditDescription: data.allowEditDescription,
      ...minimums,
      imageUrl: data.imageUrl || null,
      imageSize: data.imageSize || null,
      ...compositionSale.body,
      items: data.items?.map((item, itemIndex) => ({
        id: editMode ? item.id : undefined,
        name: item.name,
        unitKind: item.unitKind,
        // Sem preço, e não preço zero: ele vem depois da composição
        // Pela composição, o preço não vai: mandá-lo voltaria ao tabelado
        unitCost: composeFirst
          ? null
          : itemIndex === 0 &&
              data.items.length === 1 &&
              compositionSale.keepsPrice(item.unitKind)
            ? undefined
            : item.unitCost,
        salePrice: item.salePrice,
        // ✅ Valores brutos das dimensões (enviados conforme preenchidos pelo usuário)
        // No impresso (tipo Gráfica) a largura e a altura são o tamanho da
        // peça, que conta as folhas: este cadastro não mexe nelas
        // (19/12/2026). Antes, salvar o produto por unidade apagava a medida
        ...(piece && itemIndex === 0 && item.unitKind !== 'AREA'
          ? { width: piece.width, height: piece.height }
          : data.structure === 'SHEET' && item.unitKind !== 'AREA'
            ? {}
            : {
                width: item.unitKind === 'AREA' ? item.width || null : null, // mm
                height: item.unitKind === 'AREA' ? item.height || null : null, // mm
              }),
        length: item.unitKind === 'LENGTH' ? item.length || null : null, // mm
        weight: item.unitKind === 'WEIGHT' ? item.weight || null : null, // mg
        volume: item.unitKind === 'CAPACITY' ? item.volume || null : null, // ml
        distance: item.unitKind === 'DISTANCE' ? item.distance || null : null, // metros
        duration: item.unitKind === 'DURATION' ? item.duration || null : null, // segundos
        // O setor da etapa de cobrança: o ícone fixo do fluxo (§4.16)
        sectorId: unitSectorOf(
          item,
          data.items?.length ?? 0,
          data.sectorId,
          productionSectorIds,
        ),
      })),
      productionStages: data?.productionStages?.map((stage) => ({
        id: stage?.id,
        isActive: stage?.isActive,
      })),
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let createdProduct: any = null

      // A API desatualizada recusa campo que ainda não conhece ("property X
      // should not exist"): grava sem esses campos e avisa quais ficaram de
      // fora, em vez de perder o cadastro (27/10/2026)
      const send = async (payload: Record<string, unknown>) =>
        editMode
          ? updateItemNew({ route: `/product/${productId}`, data: payload })
          : createItemNew({ route: '/product', data: payload })
      let payload: Record<string, unknown> = body
      let result = await send(payload)
      const unknown: string[] = []
      // A API aponta um campo por vez: tira e tenta de novo, até seis vezes
      for (let attempt = 0; attempt < 6 && !result.success; attempt++) {
        const field = String(result.message).match(
          /property (\w+) should not exist/,
        )?.[1]
        // O campo de dentro da unidade de venda (items.0.sectorId)
        const inItems =
          !!field &&
          !(field in payload) &&
          Array.isArray(payload.items) &&
          (payload.items as Record<string, unknown>[]).some(
            (item) => field in item,
          )
        if (!field || (!(field in payload) && !inItems)) break
        unknown.push(field)
        payload = inItems
          ? {
              ...payload,
              items: (payload.items as Record<string, unknown>[]).map((item) =>
                Object.fromEntries(
                  Object.entries(item).filter(([key]) => key !== field),
                ),
              ),
            }
          : Object.fromEntries(
              Object.entries(payload).filter(([key]) => key !== field),
            )
        result = await send(payload)
      }
      if (result.success && unknown.length) {
        toast.warning(
          `A API ainda não aceita: ${unknown.join(', ')}. O produto foi salvo sem esses campos.`,
        )
      }

      if (!result.success) {
        throw new Error(result.message)
      }

      if (editMode) {
        toast.success('Produto atualizado')
      } else {
        createdProduct = result.data
        toast.success('Produto criado')
      }

      // Save fiscal data if fiscal tab is shown and productId is available
      const savedId = editMode ? productId : createdProduct?.id
      if (!editMode && savedId) {
        // As variações gravadas, com o id: os dias da locação de cada uma
        // foram digitados pelo nome
        let savedVariations: { id: string; name: string }[] = []
        if (pendingVariations.length) {
          const res = await saveProductVariations({
            productId: savedId,
            // O papel e as cores escolhidos antes de o produto existir vão
            // junto (13/12/2026): antes ficavam só na tela
            variations: pendingVariations.map((row) => {
              const print = row as {
                paper?: { id: string } | null
                colors?: string | null
              }
              return {
                name: row.name,
                unitPrice: row.unitPrice,
                ...(print.paper ? { paperId: print.paper.id } : {}),
                ...(print.colors ? { colors: print.colors } : {}),
              }
            }),
          })
          if (!res.success)
            toast.error(`Variações não gravadas: ${res.message}`)
          else savedVariations = res.data
        }
        if (showRental && pendingRental) {
          const res = await saveRentalSettings(savedId, {
            ...(savedVariations.length ? {} : { days: pendingRental.days }),
            single: pendingRental.single,
            spot: pendingRental.spot,
            variations: savedVariations.map((variation) => ({
              id: variation.id,
              days:
                pendingRental.variationDays.find(
                  (row) => row.name === variation.name.trim(),
                )?.days ?? null,
            })),
          })
          if (!res.success) toast.error(`Locação não gravada: ${res.message}`)
        }
        setPendingVariations([])
        setPendingRental(null)
        setRentalRound((round) => round + 1)
      }
      if (showFiscalTab && savedId) {
        const fiscalData = fiscalForm.getValues()
        try {
          // createItemNew sinaliza falha pelo retorno, não por exceção — sem
          // este check um erro no upsert passaria como "salvo"
          const fiscalResult = await createItemNew({
            route: '/fiscal/product/upsert',
            data: { ...fiscalData, productId: savedId },
          })

          if (!fiscalResult.success) {
            throw new Error(fiscalResult.message)
          }

          await queryClient.invalidateQueries({
            queryKey: ['product-fiscal-data', savedId],
          })
        } catch (error) {
          // Non-fatal: product was saved, just fiscal data failed
          toast.warning(
            `Produto salvo, mas erro ao salvar dados fiscais${
              error instanceof Error && error.message
                ? `: ${error.message}`
                : '.'
            }`,
          )
        }
      }

      const saleError = await compositionSale.afterSave(
        data.items?.[0]?.unitKind,
      )
      if (saleError) {
        toast.warning(
          `Produto salvo, mas a venda pela composição não foi gravada: ${saleError}`,
        )
      }
      if (hasSaleBlock && productId && Object.keys(saleOptions).length) {
        const optionsRes = await updateAssembly({
          productId,
          values: saleOptions,
        })
        if (!optionsRes.success) {
          toast.warning(
            `Produto salvo, mas a medida no orçamento não foi gravada: ${optionsRes.message}`,
          )
        }
        await queryClient.invalidateQueries({
          queryKey: ['assembly', productId],
        })
      }

      const intent = afterSave.current
      afterSave.current = null
      if (!insertAnother || intent) {
        if (onSuccess && createdProduct) {
          onSuccess(
            createdProduct,
            intent ?? (composeFirst ? 'compose' : undefined),
          )
        }
        handleCleanForm()
        handleToggleModal()
      } else {
        onSuccess?.(createdProduct)
        reset()
        setOwnCode(false)
      }

      await queryClient.invalidateQueries()
    } catch (error) {
      const message = error instanceof Error ? error.message : ''
      if (/código.*já existe/i.test(message)) {
        const owner = await codeOwner(data.code)
        const text = owner
          ? owner.inactive
            ? `O código ${data.code} é do produto ${owner.name}, que está inativo. Use outro código ou reative esse produto.`
            : `O código ${data.code} é do produto ${owner.name}. Use outro código.`
          : `O código ${data.code} já é usado por outro produto. Use outro código.`
        setActiveTab('general')
        setError('code', { message: text })
        toast.error(text)
        return
      }
      toast.error(
        `Erro ao ${editMode ? 'editar' : 'cadastrar'} produto: ${message || 'Erro desconhecido'}`,
      )
    }
  }

  // O Tabs desmonta a aba inativa, então o <form id="new-product"> não existe no
  // DOM enquanto "Dados fiscais" está aberta e um submit nativo não encontraria
  // o formulário. Disparar o handleSubmit direto salva a partir de qualquer aba.
  const handleSave = handleSubmit(onSubmit, (errors) => {
    afterSave.current = null
    // Leva até a aba do campo inválido: no PRO, a unidade e o preço ficam na
    // aba Composição
    const onlySale = Object.keys(errors).every((key) => key === 'items')
    setActiveTab(saleInComposition && onlySale ? 'composition' : 'general')
    toast.error('Verifique os campos obrigatórios do produto.')
  })

  function handleAppendProductItems() {
    // A etapa de cobrança nasce no setor do produto (§4.16); a primeira, que
    // até aqui usava o setor do produto, passa a mostrar o dela
    const productSector = form.getValues('sectorId')
    const fallback =
      productSector && productionSectorIds.has(productSector)
        ? productSector
        : null
    if (items.fields.length === 1 && !form.getValues('items.0.sectorId')) {
      form.setValue('items.0.sectorId', fallback ?? NO_SECTOR)
    }
    items.append({
      name: '',
      unitKind: '',
      unitCost: 0,
      salePrice: 0,
      sectorId: fallback ?? NO_SECTOR,
    })
  }

  function handleRemoveCompositionProducts(index: number) {
    items.remove(index)
  }

  return (
    <PermissionGate
      permissions={[
        'product_settings:products:view',
        editMode
          ? 'product_settings:products:edit'
          : 'product_settings:products:create',
      ]}
      requireAll={true}
    >
      <Dialog open={open} onOpenChange={handleToggleModal}>
        <DialogContent
          className={cn(
            activeTab === 'composition' || activeTab === 'simulation'
              ? 'sm:max-w-[1180px]'
              : 'sm:max-w-[855px]',
          )}
        >
          <DialogHeader>
            <DialogTitle>
              <div className="flex items-center gap-4">
                <span>
                  {editMode
                    ? isOutsourced
                      ? 'Editar produto terceirizado'
                      : 'Editar produto'
                    : isOutsourced
                      ? 'Novo produto terceirizado'
                      : 'Novo produto'}
                </span>
              </div>
            </DialogTitle>
            <DialogDescription hidden></DialogDescription>
          </DialogHeader>
          <DialogBody className="p-0">
            <Tabs
              value={activeTab}
              onValueChange={(value) => setActiveTab(value as ProductTab)}
              className="flex flex-col h-full"
            >
              {/* Só a aba Produto: a barra de abas sai e não sobra a linha
                  com uma aba sozinha (Maicol, 22/12/2026) */}
              <div
                className={cn(
                  'px-6 pt-4 border-b border-gray-100',
                  !showCompositionTab && !showFiscalTab && 'hidden',
                )}
              >
                <TabsList>
                  <TabsTrigger value="general">
                    <IconPackage
                      aria-hidden
                      size={ICON_SIZE.sm}
                      className="mr-1.5"
                    />
                    Produto
                  </TabsTrigger>
                  {showCompositionTab && (
                    <TabsTrigger value="composition">
                      <IconHierarchy2
                        aria-hidden
                        size={ICON_SIZE.sm}
                        className="mr-1.5"
                      />
                      Composição
                    </TabsTrigger>
                  )}
                  {/* A simulação e o resumo por recurso saíram da frente da
                      composição (Maicol, 02/01/2027) */}
                  {showCompositionTab && editMode && productId && (
                    <TabsTrigger value="simulation">
                      <IconCalculator
                        aria-hidden
                        size={ICON_SIZE.sm}
                        className="mr-1.5"
                      />
                      {structure === 'SHEET' ? 'Resumo' : 'Simulação'}
                    </TabsTrigger>
                  )}
                  {showFiscalTab && (
                    <TabsTrigger value="fiscal">
                      <IconReceiptTax
                        aria-hidden
                        size={ICON_SIZE.sm}
                        className="mr-1.5"
                      />
                      Dados Fiscais
                    </TabsTrigger>
                  )}
                </TabsList>
              </div>

              <ScrollArea className="flex-1 max-h-[calc(100vh-280px)]">
                <TabsContent value="general" className="mt-0 p-6">
                  <Form {...form}>
                    <form
                      id="new-product"
                      onSubmit={handleSubmit(onSubmit)}
                      className="flex flex-wrap gap-4"
                      noValidate
                    >
                      <ProductStructureField
                        saved={editMode ? savedStructure : undefined}
                        sheetAvailable={hasPaperRegister}
                        rentalAvailable={hasRental}
                        printByComposition={showCompositionTab}
                        offsetAvailable={
                          hasFeature(FEATURES.COSTS.COST_BASE) &&
                          !!businessLines?.worksWithOffset
                        }
                      />
                      {/* A imagem abre o cadastro, com o setor, o grupo e o
                          nome ao lado (Maicol, 17/12/2026). */}
                      <div className="flex w-full flex-col gap-4 sm:flex-row sm:items-start">
                        <FormImageUploadBigSmall
                          control={control}
                          imageName="imageUrl"
                          sizeName="imageSize"
                          // Desce a altura do rótulo dos campos ao lado: o quadro
                          // alinha com as caixas, não com os rótulos
                          className="sm:w-[163px] sm:shrink-0 sm:pt-[26px]"
                        />
                        <div className="flex min-w-0 flex-1 flex-wrap content-start gap-4">
                          <SelectSectorField
                            name="sectorId"
                            label="Setor"
                            requiredMark
                            labelSuffix={
                              showCompositionTab || hasLiteProducts ? (
                                <InfoHint title="Setor">
                                  <p>
                                    Escolha o setor onde este produto é
                                    produzido.
                                  </p>
                                  {showCompositionTab ? (
                                    <p>
                                      Se ele passa por mais de um, escolha o que
                                      começa a produção. Os outros setores
                                      entram na Composição.
                                    </p>
                                  ) : canShowProductionStages ? (
                                    <p>
                                      Se ele passa por mais de um, escolha o
                                      principal. Os outros setores entram nas
                                      etapas de produção.
                                    </p>
                                  ) : (
                                    <p>
                                      Se ele passa por mais de um, escolha o
                                      principal.
                                    </p>
                                  )}
                                </InfoHint>
                              ) : undefined
                            }
                            width="flex-[1_0_190px]"
                          />
                          <div className="flex flex-[1_0_190px] gap-2">
                            <SelectProductGroupWithSectorField
                              name="categoryId"
                              label="Grupo de produtos"
                              requiredMark
                              width="flex-1"
                              selectedSectorId={watch('sectorId')}
                            />
                            <NewGroupInline
                              sectorId={watch('sectorId')}
                              onCreated={(id) =>
                                form.setValue('categoryId', id, {
                                  shouldDirty: true,
                                  shouldValidate: true,
                                })
                              }
                            />
                          </div>

                          <FormInput
                            name="name"
                            label="Nome do produto"
                            requiredMark
                            width="flex-[1_0_100%] sm:flex-[3_0_240px]"
                            additionalOnChange={(value) => {
                              if (items?.fields?.length === 1) {
                                form.setValue('items.0.name', String(value))
                              }
                              if (!editMode && !ownCode) {
                                form.setValue(
                                  'code',
                                  suggestProductCode(String(value || '')),
                                  { shouldValidate: !!value },
                                )
                              }
                            }}
                          />
                          {/* O código é curto: fica ao lado do nome (Maicol,
                              31/12/2026) */}
                          <FormInput
                            name="code"
                            label="Código"
                            labelSuffix={
                              <span className="ml-1 inline-flex align-middle">
                                <InfoHint title="Código do produto">
                                  <p>
                                    No produto novo, o código é sugerido a
                                    partir do nome: as primeiras letras das
                                    palavras principais, com 5 letras. Você pode
                                    trocar antes de salvar. Se o sugerido já
                                    existir, ganha um número no fim.
                                  </p>
                                  <p>
                                    Depois de salvar, o código continua
                                    editável. Ele é único na empresa e serve
                                    para achar o produto rápido na busca e na
                                    planilha.
                                  </p>
                                </InfoHint>
                              </span>
                            }
                            width="flex-[1_0_120px]"
                            placeholder={
                              editMode ? undefined : 'Sugerido pelo nome'
                            }
                            additionalOnChange={(value) => {
                              const code = String(value ?? '').toUpperCase()
                              form.setValue('code', code)
                              if (!editMode) setOwnCode(!!code)
                            }}
                            onBlur={() => {
                              // Campo apagado volta a acompanhar o nome
                              if (editMode || form.getValues('code')) return
                              form.setValue(
                                'code',
                                suggestProductCode(
                                  form.getValues('name') || '',
                                ),
                              )
                            }}
                          />
                        </div>
                      </div>
                      {!saleInComposition && saleFields}
                      {items?.fields?.length > 1 &&
                        items?.fields?.map((item, index) => (
                          <div
                            className="flex flex-wrap gap-4 bg-white p-6 rounded-xl relative justify-start w-full"
                            key={`${item.id}-${index}`}
                          >
                            {index > 0 && (
                              <Button
                                type="button"
                                size="iconSm"
                                variant="neutralGhost"
                                className="absolute top-1 right-1"
                                onClick={() =>
                                  handleRemoveCompositionProducts(index)
                                }
                              >
                                <IconTrash aria-hidden size={ICON_SIZE.sm} />
                              </Button>
                            )}
                            <div className="flex flex-wrap gap-4 w-full">
                              <FormInput
                                name={`items.${index}.name`}
                                label="Nome da unidade de venda"
                                requiredMark
                                width="flex-[2_0_240px]"
                              />
                              <UnitSectorField index={index} />
                            </div>

                            {/* Primeira linha: Seletor de unidade comercial e valor unitário */}
                            <div className="flex flex-wrap gap-4 w-full">
                              <UnitOfMeasureField
                                name={`items.${index}.unitKind`}
                                width="flex-[1_0_200px]"
                              />
                              <UnitCostInput
                                name={`items.${index}.unitCost`}
                                width="flex-[1_0_140px]"
                                index={index}
                              />
                            </div>

                            {/* Seção "Padrão de medidas do produto" */}
                            {watch(`items.${index}.unitKind`) &&
                              watch(`items.${index}.unitKind`) !== 'UNITY' && (
                                <div className="w-full">
                                  <h4 className="type-body-strong mb-3">
                                    Padrão de medidas do produto
                                  </h4>
                                  <div className="flex flex-wrap gap-4 bg-gray-50 p-4 rounded-lg">
                                    <MeasurementInput
                                      control={control}
                                      index={index}
                                      unitKind={watch(
                                        `items.${index}.unitKind`,
                                      )}
                                    />
                                    <FormBrlInput
                                      name={`items.${index}.salePrice`}
                                      label="Valor"
                                      startAdornment={<>R$</>}
                                      width="flex-[1_0_140px]"
                                      disabled
                                    />
                                  </div>
                                </div>
                              )}
                          </div>
                        ))}
                      {/* No PRO o produto cresce pela composição, e não por
                          outra unidade de venda (Maicol, 18/12/2026). As que
                          vieram do LITE continuam aparecendo acima */}
                      {SHOW_CHARGE_STAGES &&
                        canAddComposition &&
                        !showCompositionTab && (
                          <div className="w-full">
                            <Button
                              type="button"
                              variant="none"
                              className="flex justify-center items-center mx-auto gap-3 py-8"
                              onClick={handleAppendProductItems}
                            >
                              <FeaturedIcon tone="brand" Icon={IconPlus} />
                              <p className="text-sm text-gray-600 font-medium">
                                Adicionar outra unidade de venda
                              </p>
                            </Button>
                          </div>
                        )}
                      {composeFirst && (
                        <p className="w-full rounded-lg bg-gray-50 px-4 py-3 text-sm text-gray">
                          Ao salvar, você monta a composição. A unidade
                          comercial e o preço de venda vêm depois, no bloco
                          Venda, já com o custo calculado.
                        </p>
                      )}
                      {isOutsourced && <OutsourcedProductFields />}
                      {!printTable && !lateDescription && description}
                      {!printTable && editSwitches}
                      {/* Configurações avançadas de venda (16/11/2026): o
                          produto é composto acima (dados e unidades de
                          venda); numa sanfona ficam o terceirizado e as
                          regras de venda dele */}
                      {/* No cadastro novo o bloco já aparece e é gravado
                          junto com o produto (Lista Lite 30/11/2026) */}
                      {showRental && (
                        <ProductRentalSettings
                          key={
                            editMode && productId
                              ? productId
                              : `novo-${rentalRound}`
                          }
                          productId={editMode ? (productId ?? null) : null}
                          pendingVariations={pendingVariations}
                          onLocalChange={setPendingRental}
                        />
                      )}
                      {/* Na gráfica rápida, os papéis, as cores e o tamanho da
                          peça são o próprio produto (Maicol, 20/12/2026):
                          ficam à vista, fora das configurações avançadas. Ordem
                          pedida por ele em 21/12/2026: papéis e cores, tamanho
                          da peça e só então o descritivo */}
                      {printTable && (
                        <>
                          <div className="w-full rounded-xl border border-gray-200 bg-white p-4">
                            <ProductVariations
                              productId={editMode ? (productId ?? null) : null}
                              unitKind={watch('items.0.unitKind')}
                              onLocalChange={setPendingVariations}
                              showPaper
                              printGrid
                              // No PRO o impresso já tem o botão Tabela de
                              // valores ao lado da unidade; aqui fica o
                              // Abrir tabela de preços, como estava
                              hideTableButton={!soldByTable}
                              onOpenTable={() => setPrintTableOpen(true)}
                              onPricedChange={setPricedCombos}
                            />
                            {editMode && productId && printTableOpen && (
                              <PrintTableDialog
                                open
                                onOpenChange={setPrintTableOpen}
                                productId={productId}
                                productName={watch('name') || ''}
                                unitKind={watch('items.0.unitKind') || 'UNITY'}
                              />
                            )}
                          </div>
                          <div className="w-full rounded-xl border border-gray-200 bg-white p-4">
                            <PieceSizeField
                              value={pieceSize}
                              onChange={setPieceSize}
                            />
                          </div>
                          {/* Tabelar valores (Maicol, 21/12/2026): salva o que
                              foi preenchido e abre a tabela; com preço
                              digitado, vira "Tabela de valores" e a pessoa
                              segue no cadastro até salvar */}
                          {!soldByTable && (
                            <PermissionGate
                              requireAll
                              permissions={[
                                'product_settings:products:edit',
                                'values:values:view',
                              ]}
                            >
                              <div className="w-full">
                                <Button
                                  type="button"
                                  variant={
                                    pricedCombos > 0
                                      ? 'successLight'
                                      : 'default'
                                  }
                                  LeftIcon={IconTable}
                                  disabled={form.formState?.isSubmitting}
                                  onClick={() => {
                                    if (editMode && productId) {
                                      setPrintTableOpen(true)
                                      return
                                    }
                                    afterSave.current = 'table'
                                    handleSave()
                                  }}
                                >
                                  {pricedCombos > 0
                                    ? 'Tabela de valores'
                                    : 'Tabelar valores'}
                                </Button>
                              </div>
                            </PermissionGate>
                          )}
                        </>
                      )}
                      {printTable && !lateDescription && description}
                      {printTable && editSwitches}
                      {/* Complementos (Maicol, 20/12/2026): o que se
                          acrescenta ao item depois de lançado, em qualquer
                          produto do LITE em diante. O produto precisa existir
                          para receber os dele */}
                      {hasLiteProducts &&
                        !(product as { isComplement?: boolean } | undefined)
                          ?.isComplement && (
                          <div className="w-full rounded-xl border border-gray-200 bg-white p-4">
                            {editMode && productId ? (
                              <ProductComplements
                                productId={productId}
                                categoryId={watch('categoryId') || ''}
                                sectorId={watch('sectorId') || ''}
                                printProduct={
                                  structure === 'SHEET' ||
                                  structure === 'OFFSET'
                                }
                              />
                            ) : (
                              <div className="space-y-1">
                                <h4 className="type-card-title">Processos</h4>
                                <p className="text-xs text-gray">
                                  Salve o produto para acrescentar os processos
                                  dele: acabamentos, serviços a mais ou despesas
                                  cobradas à parte.
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      {/* As etapas de produção do produto são só do LITE
                          (Maicol, 25/11/2026). Do PRO em diante quem diz por
                          onde o produto passa é a composição */}
                      {canShowProductionStages && !showCompositionTab && (
                        <ProductionStagesSection />
                      )}
                      {/* As configurações avançadas de venda ficam por último
                          (Maicol, 20/12/2026) */}
                      {showAdvancedSale && (
                        <ProductFormAccordion
                          title="Configurações avançadas de venda"
                          description={
                            <AdvancedSaleDescription
                              variations={showVariationsBlock && !printTable}
                              priceTiers={showPriceTiers && !printTable}
                              minQuantity={showMinQuantity}
                              sheetPrinting={showSheetPrinting}
                            />
                          }
                          open={advancedSaleOpen}
                          onOpenChange={setAdvancedSaleOpen}
                          contentClassName="flex flex-col gap-4"
                        >
                          <>
                            {/* Variações do LITE em diante (PV-6, 05/10/2026;
                              plano revisto em 27/10/2026). No PRO elas vivem
                              na aba Composição */}
                            {showVariationsBlock && !printTable && (
                              <div className="w-full rounded-xl border border-gray-200 bg-white p-4">
                                <ProductVariations
                                  productId={
                                    editMode ? (productId ?? null) : null
                                  }
                                  unitKind={watch('items.0.unitKind')}
                                  onLocalChange={setPendingVariations}
                                  showPaper={passesSheetPrinting || printTable}
                                  printGrid={structure === 'SHEET'}
                                />
                              </div>
                            )}
                            {/* Preço por quantidade do produto Padrão (Maicol,
                                21/12/2026): é uma configuração, fica aqui no
                                avançado e não ao lado do preço. Na gráfica a
                                tabela cruza formato, papel e cores e tem o
                                bloco próprio. No PRO as faixas continuam na
                                aba Composição */}
                            {showPriceTiers && !printTable && (
                              <div className="flex w-full flex-col gap-2 rounded-xl border border-gray-200 bg-white p-4">
                                <p className="type-card-title">
                                  Preço por quantidade
                                </p>
                                {showPriceTiers && !editMode && !printTable && (
                                  <PermissionGate
                                    requireAll
                                    permissions={[
                                      'product_settings:products:edit',
                                      'values:values:view',
                                    ]}
                                  >
                                    <div className="w-full">
                                      <Button
                                        type="button"
                                        size="sm"
                                        variant="neutralOutline"
                                        LeftIcon={IconTable}
                                        disabled={form.formState?.isSubmitting}
                                        onClick={() => {
                                          afterSave.current = 'table'
                                          handleSave()
                                        }}
                                      >
                                        Configurar preço por quantidade
                                      </Button>
                                    </div>
                                  </PermissionGate>
                                )}
                                {showPriceTiers &&
                                  editMode &&
                                  productId &&
                                  !printTable && (
                                    <PriceTableButton
                                      defaultOpen={autoOpenTable}
                                      productId={productId}
                                      productName={watch('name') || ''}
                                      basePriceCents={Math.round(
                                        convertRawToUnitCost(
                                          watch('items.0.unitKind') || 'UNITY',
                                          Number(watch('items.0.unitCost')) ||
                                            0,
                                        ),
                                      )}
                                      minQuantity={
                                        Number(watch('minQuantity')) > 0
                                          ? Number(watch('minQuantity'))
                                          : null
                                      }
                                      onSaved={(value) =>
                                        form.setValue('minQuantity', value)
                                      }
                                    />
                                  )}
                              </div>
                            )}
                            {/* Impressão da gráfica rápida (12/11/2026):
                              sangria e folhas de acerto, com Papéis no plano.
                              Só no produto que passa por um setor de impressão
                              em folha (17/11/2026): a letra caixa não vê */}
                            {/* Na gráfica rápida, a sangria, as folhas de
                              acerto e a quantidade mínima ocupam uma linha só
                              (Maicol, 20/12/2026) */}
                            {showSheetPrinting && editMode && productId ? (
                              <ProductPrintSettings
                                productId={productId}
                                extra={
                                  showMinQuantity ? minQuantityField : undefined
                                }
                              />
                            ) : (
                              <>
                                {showSheetPrinting && (
                                  <p className="w-full text-xs text-gray">
                                    Salve o produto para configurar a impressão:
                                    sangria e folhas de acerto.
                                  </p>
                                )}
                                {showMinQuantity && (
                                  <div className="w-full rounded-xl border border-gray-200 bg-white p-4">
                                    {minQuantityField}
                                  </div>
                                )}
                              </>
                            )}
                          </>
                        </ProductFormAccordion>
                      )}
                      {lateDescription && description}
                    </form>
                  </Form>
                </TabsContent>

                {/* A composição e a simulação são o mesmo editor, que continua
                    montado na troca de aba: a medida simulada não se perde */}
                {showCompositionTab &&
                  editMode &&
                  productId &&
                  editorOpened && (
                    <div
                      role="tabpanel"
                      className="p-6"
                      hidden={
                        !['composition', 'simulation'].includes(activeTab)
                      }
                    >
                      <TooltipProvider>
                        <AssemblyEditor
                          productId={productId}
                          embedded
                          section={
                            activeTab === 'simulation'
                              ? 'simulation'
                              : 'composition'
                          }
                        />
                      </TooltipProvider>
                    </div>
                  )}
                {/* O bloco Venda, abaixo da composição. Sempre montado: o
                    Salvar vale a partir de qualquer aba */}
                {hasSaleBlock && (
                  <div
                    className="px-6 pb-6"
                    hidden={activeTab !== 'composition'}
                  >
                    <Form {...form}>
                      {/* Sem nada a mostrar (a composição ainda não foi
                          lida), o bloco não aparece vazio */}
                      <Card className="[&:has([data-sale-content]:empty)]:hidden">
                        <CardHeader>
                          <CardTitle>Venda</CardTitle>
                        </CardHeader>
                        <CardContent
                          data-sale-content
                          className="flex flex-col gap-4 px-6 pb-6"
                        >
                          {saleInComposition && saleFields}
                          <AssemblySaleOptions
                            productId={productId ?? ''}
                            enabled={open && hasSaleBlock}
                            value={saleOptions}
                            onChange={setSaleOptions}
                          />
                        </CardContent>
                      </Card>
                    </Form>
                  </div>
                )}
                {showCompositionTab && !(editMode && productId) && (
                  <TabsContent value="composition" className="mt-0 p-6">
                    <div className="flex flex-col items-center gap-3 py-16 text-center">
                      <FeaturedIcon tone="brand" Icon={IconHierarchy2} />
                      <p className="text-base font-semibold text-gray-700">
                        O fluxo de etapas vem depois de salvar
                      </p>
                      <p className="max-w-md text-sm text-gray">
                        Preencha a aba Produto e salve. O produto reabre nesta
                        aba para você montar as etapas, com os processos,
                        materiais e tempos de cada uma.
                      </p>
                    </div>
                  </TabsContent>
                )}

                {showFiscalTab && (
                  <TabsContent value="fiscal" className="mt-0 p-6">
                    <Form {...fiscalForm}>
                      <form
                        id="new-product-fiscal"
                        onSubmit={handleSave}
                        noValidate
                      >
                        <ProductFiscalTab />
                      </form>
                    </Form>
                  </TabsContent>
                )}
              </ScrollArea>
            </Tabs>
          </DialogBody>
          <DialogFooter className="sm:justify-between">
            <div className="flex items-center space-x-2">
              {!editMode ? (
                <CheckboxBasic
                  name="inserir-outro"
                  label="Inserir outro depois deste"
                  checked={editMode ? false : insertAnother}
                  onCheckedChange={(value) => setInsertAnother(value)}
                />
              ) : (
                <PermissionGate
                  permissions={['product_settings:products:delete']}
                >
                  <Button
                    type="button"
                    variant={isActive ? 'errorOutline' : 'successOutline'}
                    onClick={() => setInactivateOpen(true)}
                  >
                    {isActive ? 'Inativar' : 'Ativar'}
                  </Button>
                </PermissionGate>
              )}
            </div>
            <div className="space-x-4">
              <Button
                type="button"
                variant="neutralOutline"
                onClick={handleToggleModal}
              >
                Cancelar
              </Button>
              {process.env.NODE_ENV === 'development' && (
                <Button
                  type="button"
                  variant="neutralOutline"
                  onClick={() => {
                    form.trigger()
                    console.info('form', form.getValues())
                    console.info('errors', form.formState.errors)
                  }}
                >
                  Trigger
                </Button>
              )}
              <Button
                type="button"
                onClick={handleSave}
                RightIcon={IconCircleCheck}
                disabled={form.formState?.isSubmitting}
                isLoading={form.formState?.isSubmitting}
              >
                Salvar
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
        {editMode && productId && (
          <InactivateProductDialog
            product={{
              id: productId,
              name: product?.name || 'este produto',
              active: !!isActive,
            }}
            open={inactivateOpen}
            onOpenChange={setInactivateOpen}
          />
        )}
      </Dialog>
    </PermissionGate>
  )
}

export const NewProduct = React.memo(NewProductModal)

// O exemplo da quantidade mínima acompanha a unidade comercial (27/10/2026).
// Em JSX para a biblioteca de idiomas enxergar os textos (IN-7)
function MinimumExample({ unitKind }: { unitKind: UnitKind }) {
  switch (unitKind) {
    case 'AREA':
      return (
        <>
          Abaixo dela, o item é cobrado pela quantidade mínima: a R$ 100,00 o m²
          com mínimo de 0,5 m², o item sai por R$ 50,00 mesmo com 0,2 m² de
          arte. A medida digitada permanece, e a área total aparece em vermelho
          apontando o mínimo.
        </>
      )
    case 'LENGTH':
      return (
        <>
          Abaixo dela, o item é cobrado pela quantidade mínima: a R$ 20,00 o
          metro com mínimo de 0,5 m, o item sai por R$ 10,00 mesmo com 0,3 m. A
          medida digitada permanece, e o total aponta o mínimo em vermelho.
        </>
      )
    case 'WEIGHT':
      return (
        <>
          Abaixo dela, o item é cobrado pela quantidade mínima: a R$ 40,00 o
          quilo com mínimo de 0,5 kg, o item sai por R$ 20,00 mesmo com 0,2 kg.
          O peso digitado permanece, e o total aponta o mínimo em vermelho.
        </>
      )
    case 'CAPACITY':
      return (
        <>
          Abaixo dela, o item é cobrado pela quantidade mínima: a R$ 30,00 o
          litro com mínimo de 0,5 l, o item sai por R$ 15,00 mesmo com 0,2 l. A
          quantidade digitada permanece, e o total aponta o mínimo em vermelho.
        </>
      )
    case 'DISTANCE':
      return (
        <>
          Abaixo dela, o item é cobrado pela quantidade mínima: a R$ 5,00 o
          quilômetro com mínimo de 10 km, o item sai por R$ 50,00 mesmo com 4
          km. A distância digitada permanece, e o total aponta o mínimo em
          vermelho.
        </>
      )
    case 'DURATION':
      return (
        <>
          Abaixo dela, o item é cobrado pela quantidade mínima: a R$ 80,00 a
          hora com mínimo de 1 h, o item sai por R$ 80,00 mesmo com 30 minutos.
          O tempo digitado permanece, e o total aponta o mínimo em vermelho.
        </>
      )
    case 'UNITY':
    default:
      return (
        <>
          O item já nasce com essa quantidade no orçamento e, abaixo dela, é
          cobrado pela quantidade mínima: a R$ 1,00 a unidade com mínimo de 100
          un, o item sai por R$ 100,00 mesmo com 50 pedidas. A quantidade
          digitada permanece, e o total aponta o mínimo em vermelho.
        </>
      )
  }
}

// O que a sanfona "Configurações avançadas de venda" tem neste plano e
// nesta estrutura (18/11/2026). Em JSX para a biblioteca de idiomas (IN-7)
function AdvancedSaleDescription({
  variations,
  priceTiers,
  minQuantity,
  sheetPrinting,
}: {
  variations: boolean
  priceTiers: boolean
  minQuantity: boolean
  sheetPrinting: boolean
}) {
  if (variations && sheetPrinting)
    return (
      <>
        Variações, preço por quantidade, quantidade mínima e impressão em folha.
      </>
    )
  if (variations)
    return <>Variações, preço por quantidade e quantidade mínima.</>
  if (priceTiers) return <>Preço por quantidade e quantidade mínima.</>
  if (minQuantity && sheetPrinting)
    return <>Quantidade mínima e impressão em folha.</>
  if (minQuantity) return <>Quantidade mínima.</>
  return <>Impressão em folha: sangria e folhas de acerto.</>
}

export function NewProductTriggerButton({
  editMode,
  outsourced,
  onOpenChange,
}: {
  editMode?: boolean
  // O botão "Produto terceirizado" (T-5): o mesmo formulário, já com o
  // bloco do terceirizado aberto
  outsourced?: boolean
  onOpenChange: (open: boolean) => void
}) {
  if (outsourced) {
    return (
      <Button
        type="button"
        variant="neutralOutline"
        LeftIcon={IconTruckDelivery}
        onClick={() => onOpenChange(true)}
      >
        Produto terceirizado
      </Button>
    )
  }
  return (
    <Button
      type="button"
      variant={editMode ? 'neutralGhost' : 'default'}
      size={editMode ? 'icon' : 'default'}
      RightIcon={editMode ? IconPencil : IconPlus}
      onClick={() => onOpenChange(true)}
    >
      {editMode ? '' : 'Novo produto'}
    </Button>
  )
}
