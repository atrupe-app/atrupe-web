// O modal "Qual item deseja adicionar?". O primeiro passo é a grade de
// setores (decisão do dono do produto, 23/10/2026, que volta atrás no ORC-1
// de 06/10): o vendedor escolhe o setor e cai na lista dele, com a busca pelo
// nome. A lista se divide em duas abas, Produtos e Materiais (31/12/2026: antes
// eram os setores em abas); para trocar de setor, Voltar. "Composição" é o
// último botão da grade, tracejado, para o que não existe pronto (ORC-11). Os
// materiais são os de venda direta (ORG-1).

// React
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
} from 'react'

// UI
import {
  Dialog,
  DialogBody,
  DialogTitle,
  DialogFooter,
  DialogHeader,
  DialogContent,
  DialogDescription,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { FeaturedIcon } from '@/components/ui/featured-icon'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table'
import { TableSkeletonRows } from '@/components/common/TableSkeleton'

// Components
import { Form } from '@/components/ui/form'
import { FeatureGate } from '@/components/common/FeatureGate'
import {
  ActivateSectorsButton,
  useCanActivateSectors,
} from '@/components/common/ActivateSectorsButton'
import { CollapsibleFilters } from '@/components/common/CollapsibleFilters'
import { CategorySelectField } from '@/components/common/form/global-inputs/CategorySelectField'
import { convertRawToUnitCost } from '@/components/common/form/global-inputs/products/UnitCostInput'

// Icons
import {
  IconBoxOff,
  IconPuzzle,
  IconSearch,
  IconArrowLeft,
  IconQuestionMark,
  IconLayoutGridAdd,
  IconTruckDelivery,
} from '@tabler/icons-react'
import { Icon } from '@/components/ui/icon'

// Third-party
import * as z from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'

// Hooks / Store / Consts
import { IProduct, useProducts } from '@/hooks/queries/useProduct'
import { useSector } from '@/hooks/queries/useSector'
import { useSectorWithProducts } from '@/hooks/queries/useSectorWithProducts'
import { useQuotation } from '@/contexts/quotationContext'
import { sectorIcons } from '@/consts/sectors'
import { FEATURES } from '@/consts/features'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'

// Actions
import { getDataOld } from '@/actions/_cruds'
import { getDirectSaleMaterials } from '@/actions/material-item'

// Utils
import { parseCurrencyToBrl } from '@/lib/utils'

// Helper para converter unitKind para símbolo da unidade
export function getUnitSymbol(unitKind: string | null | undefined): string {
  switch (unitKind?.toUpperCase()) {
    case 'AREA':
      return 'm²'
    case 'LENGTH':
      return 'm'
    case 'CAPACITY':
      return 'L'
    case 'WEIGHT':
      return 'kg'
    case 'DISTANCE':
      return 'km'
    case 'DURATION':
      return 'h'
    case 'UNITY':
    default:
      return 'un'
  }
}

// A ordem dos setores na janela (Maicol, 30/12/2026): começa sempre pela
// Criação e termina sempre pela Instalação; o que fica no meio segue a ordem
// dos setores da empresa (Configurações › Setores), que é a ordem em que a
// lista chega. Composição e Terceirizado vêm depois, fora desta lista. Antes
// a sequência do meio era fixa no código e ignorava a ordem da empresa.
const FIRST_KEYWORDS = ['criação', 'criacao']
const LAST_KEYWORDS = ['instalação', 'instalacao']

const sectorRank = (name: string) => {
  const lower = name.toLowerCase()
  if (FIRST_KEYWORDS.some((keyword) => lower.includes(keyword))) return 0
  if (LAST_KEYWORDS.some((keyword) => lower.includes(keyword))) return 2
  return 1
}

export function sortSectors<T extends { name: string }>(sectors: T[]) {
  // A ordenação é estável: dentro de cada faixa vale a ordem de chegada
  return sectors
    .map((sector, index) => ({ sector, index }))
    .sort(
      (a, b) =>
        sectorRank(a.sector.name) - sectorRank(b.sector.name) ||
        a.index - b.index,
    )
    .map(({ sector }) => sector)
}

const normalize = (value: string) =>
  value.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

const schema = z.object({
  categoryId: z.string().optional(),
})

type FormData = z.infer<typeof schema>

// O que a lista de produtos traz a mais do tipo Gráfica
type SheetProduct = {
  structure?: string
  variations?: { unitPrice: number | null }[]
}

type ListTab = 'products' | 'materials'

export function QuotationItemsModal({ open }: { open: boolean }) {
  const { updateQuotationData, openChangeModal, targetItem } = useQuotation()
  // Dentro de um item só entram produto do catálogo e terceirizado avulso:
  // a composição e o material de venda direta criam item próprio
  const into = targetItem ? `Entra dentro de ${targetItem.name}` : null
  // Chave que nenhum plano tem: esconde a Composição quando há item de destino
  const composeFeatures = targetItem
    ? ['sem-composicao-dentro-do-item']
    : [FEATURES.COSTS.COST_BASE]
  const pickOutsourced = () => {
    if (!targetItem) return openChangeModal(true, 'outsourcedItem')
    const itemId = targetItem.id
    openChangeModal(false)
    window.dispatchEvent(
      new CustomEvent('atrupe:add-loose-into', { detail: { itemId } }),
    )
  }

  const {
    data: sectorsRes,
    isLoading: firstLoadSectors,
    isFetching: fetchingSectors,
    refetch: refetchSectors,
  } = useSectorWithProducts()
  const {
    data: productsList,
    isLoading: loadingProducts,
    refetch,
  } = useProducts()
  const noSectors = Array.isArray(sectorsRes) && !sectorsRes.length
  // O total conta os inativos, que a lista de produtos deixa de fora: quem
  // desligou todos os setores tem produtos, e a frase da conta vazia não vale
  const { data: totals, isLoading: loadingTotals } = useQuery({
    queryKey: ['product-totals'],
    queryFn: () => getDataOld({ route: 'productTotalsRoute' }),
    enabled: open && noSectors,
    retry: false,
  })
  // Sem setor na lista, a janela confere de novo antes de dizer que falta algo
  const loadingSectors =
    firstLoadSectors || (noSectors && (fetchingSectors || loadingTotals))
  // Os materiais de venda direta, do cadastro de materiais (Fase 4.4): sem
  // a base de custos no plano, a API devolve a lista vazia
  const { data: materialsRes, isLoading: loadingMaterials } = useQuery({
    queryKey: ['direct-sale-materials'],
    queryFn: () => getDirectSaleMaterials(),
    enabled: open,
  })

  const [search, setSearch] = useState('')
  const [sectorId, setSectorId] = useState('')
  const [tab, setTab] = useState<ListTab>('products')
  // Primeiro a grade de setores; escolhido o setor, a lista dele
  const [step, setStep] = useState<'sectors' | 'list'>('sectors')
  const { hasFeature } = usePlanFeatures()
  const printByTable = hasFeature(FEATURES.COSTS.COST_BASE)

  // Revalida os produtos e os setores e volta à grade sempre que o modal
  // abrir. A lista de setores fica guardada sem prazo, e o setor pode ter sido
  // ativado em outra aba
  useEffect(() => {
    if (open) {
      refetch()
      refetchSectors()
      setSearch('')
      setSectorId('')
      setTab('products')
      setStep('sectors')
    }
  }, [open, refetch, refetchSectors])

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    values: { categoryId: '' },
  })
  const categoryId = form.watch('categoryId')

  // A grade traz os setores com produto e os que só têm material de venda
  // direta (Maicol, 31/12/2026), na ordem dos setores da empresa. Dentro de um
  // item não entra material, e ficam só os com produto
  const { data: companySectors, isLoading: loadingCompanySectors } = useSector()
  const sectors = useMemo(() => {
    const withProducts = sectorsRes || []
    if (targetItem || !materialsRes?.data.length) {
      return sortSectors(withProducts)
    }
    const names = new Set(
      materialsRes.data.map((material) => normalize(material.sector)),
    )
    const ids = new Set(withProducts.map((sector) => sector.id))
    const onlyMaterials = (companySectors || []).filter(
      (sector) =>
        sector.isActive &&
        !ids.has(sector.id) &&
        names.has(normalize(sector.name)),
    )
    if (!onlyMaterials.length) return sortSectors(withProducts)
    const position = new Map(
      (companySectors || []).map((sector) => [sector.id, sector.position ?? 0]),
    )
    return sortSectors(
      [...withProducts, ...onlyMaterials].sort(
        (a, b) =>
          (position.get(a.id) ?? 0) - (position.get(b.id) ?? 0) ||
          a.name.localeCompare(b.name),
      ),
    )
  }, [sectorsRes, companySectors, materialsRes, targetItem])
  // Espera tudo que entra na grade: ela cresceria depois de aberta
  const loadingGrid =
    loadingSectors ||
    (!targetItem && (loadingMaterials || loadingCompanySectors))
  // A conta sem nenhum produto (31/12/2026): a grade abria só com o
  // Terceirizado, sem dizer que os produtos vêm da ativação dos setores
  const canActivateSectors = useCanActivateSectors()
  const noProducts = !sectors.length && totals?.TOTAL === 0
  const currentSector = sectors.find((sector) => sector.id === sectorId)

  const term = normalize(search.trim())

  const products = useMemo(() => {
    if (!productsList) return []
    return productsList
      .filter((product) => product.isActive !== false)
      .filter((product) => product.sectorId === sectorId)
      .filter((product) => !categoryId || product.categoryId === categoryId)
      .filter(
        (product) =>
          !term ||
          normalize(product.name).includes(term) ||
          normalize(product.code || '').includes(term),
      )
  }, [productsList, sectorId, categoryId, term])

  // Os materiais de venda direta do setor escolhido. O setor vai pelo nome (o
  // cadastro de materiais guarda o nome, não o id)
  const sectorKey = normalize(currentSector?.name || '')
  const sectorMaterials = useMemo(
    () =>
      targetItem
        ? []
        : (materialsRes?.data || []).filter(
            (material) => normalize(material.sector) === sectorKey,
          ),
    [materialsRes, targetItem, sectorKey],
  )
  const materials = useMemo(
    () =>
      sectorMaterials.filter(
        (material) =>
          !term ||
          normalize(material.name).includes(term) ||
          normalize(material.code).includes(term),
      ),
    [sectorMaterials, term],
  )
  // A aba Materiais só existe no setor que tem material de venda direta
  // (31/12/2026); sem ela não há o que dividir, e fica só a lista de produtos
  const hasTabs = sectorMaterials.length > 0
  const showMaterials = hasTabs && tab === 'materials'

  const handleSelectProduct = (product: IProduct) => {
    updateQuotationData({
      productId: product.id,
      sectorId: product.sectorId,
      categoryId: categoryId || null,
    })
    openChangeModal(true, 'productDetail')
  }

  const handleSelectMaterial = (materialId: string) => {
    updateQuotationData({ materialId })
    openChangeModal(true, 'materialItem')
  }

  /**
   * Preço exibido na listagem.
   *
   * Preferimos o total (`salePrice` somado dos itens). Produto vendido por
   * unidade dimensional (m², metro, kg, hora…) sem medida cadastrada não tem
   * total — nesse caso mostramos o preço por unidade de exibição, convertendo
   * o `unitCost` bruto (R$/mm², R$/segundo…) de volta, como a tela de produtos.
   */
  const getDisplayPrice = useCallback(
    (product: IProduct): { value: number; unit: string } => {
      const total = (product.items ?? []).reduce(
        (sum, item) => sum + (item.salePrice ?? 0) * (item?.quantity ?? 1),
        0,
      )
      if (total > 0) return { value: total, unit: '' }
      const firstItem = product.items?.[0]
      if (!firstItem?.unitCost) {
        return { value: product?.salePrice ?? 0, unit: '' }
      }
      const unitSymbol = getUnitSymbol(firstItem.unitKind)
      return {
        value: convertRawToUnitCost(firstItem.unitKind, firstItem.unitCost),
        unit: unitSymbol === 'un' ? '' : `/${unitSymbol}`,
      }
    },
    [],
  )

  const loading = loadingSectors || loadingProducts
  const empty =
    !loading && !(showMaterials ? materials.length : products.length)
  const rowProps = (select: () => void) => ({
    role: 'button' as const,
    tabIndex: 0,
    className: 'cursor-pointer',
    onClick: select,
    onKeyDown: (event: React.KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        select()
      }
    },
  })

  // Grade equilibrada: no máximo 4 por linha, e as linhas com o mesmo
  // número de botões (6 → 3 + 3, 7 → 4 + 3, 5 → 3 + 2). A última linha fica
  // centralizada. Conta o botão "Composição" só quando o plano o mostra
  const TILE_PX = 120
  const GAP_PX = 12
  // e o "Terceirizado" (T-6), que todo plano tem
  const showOutsourced =
    hasFeature(FEATURES.SALES.OUTSOURCED_ITEM) ||
    hasFeature(FEATURES.PRODUCTS.PRODUCT_COMPOSITION)
  const tiles =
    sectors.length +
    (hasFeature(FEATURES.COSTS.COST_BASE) ? 1 : 0) +
    (showOutsourced ? 1 : 0)
  const balanced = (max: number) =>
    Math.max(1, Math.ceil(tiles / Math.max(1, Math.ceil(tiles / max))))
  const perRow = balanced(4)
  const gridMaxWidth = perRow * TILE_PX + (perRow - 1) * GAP_PX
  // No celular, até 3 por linha, com a mesma conta (6 → 3 + 3, 8 → 3 + 3 + 2),
  // e o cartão encolhe para caber: 120 px fixos estouravam a tela (20/11/2026)
  const perRowMobile = balanced(3)
  // Classe literal: o Tailwind não gera classe montada com variável. O 12px
  // é o GAP_PX (gap-3)
  const tileSize =
    'h-[120px] w-[120px] max-sm:aspect-square max-sm:h-auto max-sm:w-[calc((100%_-_12px_*_(var(--per-row)_-_1))_/_var(--per-row))]'

  if (step === 'sectors') {
    return (
      <Dialog open={open} onOpenChange={openChangeModal}>
        <DialogContent className="sm:max-w-fit">
          <DialogHeader className="border-0 bg-transparent pb-0">
            <DialogTitle className="flex flex-col items-center justify-center gap-4">
              <FeaturedIcon tone="brand" Icon={IconLayoutGridAdd} size="lg" />
              <span className="w-full text-center text-lg font-semibold text-gray-900">
                Qual item deseja adicionar?
              </span>
              {into && (
                <span className="w-full text-center text-sm font-normal text-gray-600">
                  {into}
                </span>
              )}
            </DialogTitle>
            <DialogDescription className="sr-only">
              Escolha o setor do item
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            {!loadingGrid && noProducts && (
              <div className="mx-auto mb-6 flex max-w-xs flex-col items-center gap-4 text-center">
                <p className="text-sm text-gray-600">
                  {canActivateSectors
                    ? 'Sua conta ainda não tem produtos: ative os setores da sua empresa e escolha o que você vende em cada um.'
                    : 'Sua conta ainda não tem produtos: peça ao administrador da conta para ativar os setores da empresa.'}
                </p>
                {canActivateSectors && <ActivateSectorsButton />}
              </div>
            )}
            {loadingGrid ? (
              <div className="flex justify-center py-8">
                <span className="size-6 animate-spin rounded-full border-2 border-gray-300 border-t-transparent" />
              </div>
            ) : (
              <div
                className="mx-auto flex flex-wrap justify-center gap-3 sm:max-w-[var(--grid-max)]"
                style={
                  {
                    '--grid-max': `${gridMaxWidth}px`,
                    '--per-row': perRowMobile,
                  } as CSSProperties
                }
              >
                {sectors.map((sector) => (
                  <Button
                    key={sector.id}
                    type="button"
                    variant="neutralOutline"
                    className={`${tileSize} flex-col overflow-hidden rounded-xl border-none p-2 text-gray-600 shadow-sm [&_svg]:!size-10`}
                    onClick={() => {
                      setSectorId(sector.id)
                      form.setValue('categoryId', '')
                      // O setor só com material abre direto nele
                      setTab(
                        productsList?.some(
                          (product) =>
                            product.sectorId === sector.id &&
                            product.isActive !== false,
                        ) || loadingProducts
                          ? 'products'
                          : 'materials',
                      )
                      setStep('list')
                    }}
                  >
                    {/* 40 px, o tamanho da grade em produção: o botão é uma
                        ilustração de 120 px, fora da escala sm/md/lg. O
                        Button força o SVG a 20 px; o [&_svg]:!size-10 do
                        botão vence (com !, porque a regra do Button vem depois no CSS) */}
                    <Icon
                      icon={sectorIcons[sector.icon]?.icon || IconQuestionMark}
                      size="lg"
                      className="mb-2 size-10"
                    />
                    <span className="text-wrap text-xs">{sector.name}</span>
                  </Button>
                ))}
                {/* Composição é o último botão, e é a exceção (ORC-11): para
                    quando o produto não existe pronto. É do PRO: monta o item
                    com processos e materiais, cadastros do PRO (decisão do
                    dono do produto, 23/10/2026). Nas cores do ícone do modal,
                    para se distinguir dos setores */}
                <FeatureGate features={composeFeatures}>
                  <Button
                    type="button"
                    variant="neutralOutline"
                    className={`${tileSize} flex-col overflow-hidden rounded-xl border border-dashed border-brand-200 bg-brand-50 p-2 text-brand-600 shadow-none hover:bg-brand-100 [&_svg]:!size-10`}
                    title="Montar um item que não existe pronto"
                    onClick={() => openChangeModal(true, 'composeItem')}
                  >
                    <Icon
                      icon={IconPuzzle}
                      size="lg"
                      className="mb-2 size-10"
                    />
                    <span className="text-wrap text-xs">Composição</span>
                  </Button>
                </FeatureGate>
                {/* O serviço terceirizado avulso como item (T-6): como no
                    legado, um botão ao lado dos setores; já no START */}
                {showOutsourced ? (
                  <Button
                    type="button"
                    variant="neutralOutline"
                    className={`${tileSize} flex-col overflow-hidden rounded-xl border border-dashed border-brand-200 bg-brand-50 p-2 text-brand-600 shadow-none hover:bg-brand-100 [&_svg]:!size-10`}
                    title="Serviço contratado de fornecedor só para esta venda"
                    onClick={pickOutsourced}
                  >
                    <Icon
                      icon={IconTruckDelivery}
                      size="lg"
                      className="mb-2 size-10"
                    />
                    <span className="text-wrap text-xs">Terceirizado</span>
                  </Button>
                ) : null}
              </div>
            )}
          </DialogBody>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog open={open} onOpenChange={openChangeModal}>
      <DialogContent className="sm:max-w-[855px]">
        <DialogHeader>
          <DialogTitle>
            <div className="flex items-center gap-4">
              <span>Qual item deseja adicionar?</span>
              {currentSector && (
                <span className="text-sm font-normal text-gray-600">
                  {currentSector.name}
                </span>
              )}
              {into && (
                <span className="text-sm font-normal text-gray-600">
                  {into}
                </span>
              )}
            </div>
          </DialogTitle>
          <DialogDescription className="sr-only">
            Busque o produto ou o material pelo nome
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-4">
          {/* No celular, a busca e o grupo ficam atrás da lupa e do funil, e a
              lista aparece primeiro (ajuste de mobile, 20/11/2026) */}
          <CollapsibleFilters
            className="sm:flex sm:flex-wrap sm:items-end sm:gap-4 sm:space-y-0"
            searchClassName="sm:flex-[1_0_260px]"
            contentClassName="sm:flex-[1_0_200px]"
            searchActive={!!search}
            activeCount={categoryId && !showMaterials ? 1 : 0}
            search={
              <div className="space-y-1.5">
                <label
                  htmlFor="quotation-item-search"
                  className="text-sm font-medium text-gray-700"
                >
                  Buscar pelo nome
                </label>
                <Input
                  id="quotation-item-search"
                  autoFocus
                  value={search}
                  placeholder={
                    showMaterials
                      ? 'Nome ou código do material'
                      : 'Nome ou código do produto'
                  }
                  startAdornment={<Icon icon={IconSearch} size="md" />}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
            }
          >
            {!showMaterials ? (
              <Form {...form}>
                <form
                  className="flex flex-[1_0_200px]"
                  onSubmit={(event) => event.preventDefault()}
                >
                  <CategorySelectField<FormData>
                    name="categoryId"
                    label="Grupo de produtos"
                    width="w-full"
                    sectorId={sectorId}
                  />
                </form>
              </Form>
            ) : null}
          </CollapsibleFilters>

          {hasTabs && (
            <Tabs
              value={tab}
              onValueChange={(value) => setTab(value as ListTab)}
            >
              <TabsList>
                <TabsTrigger value="products" badge={products.length}>
                  Produtos
                </TabsTrigger>
                <TabsTrigger value="materials" badge={materials.length}>
                  Materiais
                </TabsTrigger>
              </TabsList>
            </Tabs>
          )}

          <div className="rounded-xl border border-gray-200 bg-white h-[calc(50vh-100px)] min-h-[220px] overflow-y-auto">
            {/* Sem a lista ainda, "Nada encontrado" seria falso: a forma da
                tabela no lugar */}
            {loading ? (
              <Table className="table-fixed">
                <TableBody>
                  <TableSkeletonRows cols={4} rows={6} />
                </TableBody>
              </Table>
            ) : empty ? (
              <div className="flex h-full items-center justify-center">
                <div className="text-center">
                  <FeaturedIcon Icon={IconBoxOff} size="lg" tone="brand" />
                  <p className="mt-4 mb-1 text-lg font-semibold">
                    Nada encontrado
                  </p>
                  <p className="text-sm text-gray">
                    {showMaterials
                      ? 'Tente outro nome.'
                      : term
                        ? 'Tente outro nome ou outro setor.'
                        : 'Nenhum produto liberado para venda neste setor.'}
                  </p>
                </div>
              </div>
            ) : (
              <Table className="table-fixed">
                <TableBody>
                  {(showMaterials ? [] : products).map((item) => {
                    const price = getDisplayPrice(item)
                    // O impresso do PRO é vendido pela tabela de valores
                    // (19/12/2026): o preço único do cadastro não vale para
                    // ele, e o preço certo aparece ao escolher papel e cores
                    const byTable =
                      printByTable &&
                      (item as SheetProduct).structure === 'SHEET' &&
                      ((item as SheetProduct).variations || []).some(
                        (variation) => variation.unitPrice !== null,
                      )
                    return (
                      <TableRow
                        key={item.id}
                        {...rowProps(() => handleSelectProduct(item))}
                      >
                        <TableCell className="w-[15%] truncate font-normal text-gray-600 max-sm:hidden">
                          {item.code}
                        </TableCell>
                        <TableCell className="truncate text-left text-gray-900">
                          {item.name}
                        </TableCell>
                        <TableCell className="w-[14%] text-right">
                          <Badge variant="blueLight" size="lg">
                            {getUnitSymbol(item.items?.[0]?.unitKind)}
                          </Badge>
                        </TableCell>
                        <TableCell className="w-[22%] whitespace-nowrap text-start">
                          {byTable ? (
                            <span className="text-gray-600">
                              Tabela de valores
                            </span>
                          ) : (
                            <>
                              {parseCurrencyToBrl(price.value)}
                              {price.unit && (
                                <span className="text-gray-500">
                                  {price.unit}
                                </span>
                              )}
                            </>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                  {/* Material de venda direta (ORG-1) */}
                  {(showMaterials ? materials : []).map((material) => {
                    const prices = [
                      material.price,
                      ...material.variations.map((item) => item.price),
                    ].filter((price): price is number => price !== null)
                    const lowest = prices.length ? Math.min(...prices) : null
                    return (
                      <TableRow
                        key={`material-${material.id}`}
                        {...rowProps(() => handleSelectMaterial(material.id))}
                      >
                        <TableCell className="w-[15%] truncate font-normal text-gray-600 max-sm:hidden">
                          {material.code}
                        </TableCell>
                        <TableCell className="truncate text-left text-gray-900">
                          {material.name}
                        </TableCell>
                        <TableCell className="w-[14%] text-right">
                          <Badge variant="blueLight" size="lg">
                            {material.unit}
                          </Badge>
                        </TableCell>
                        <TableCell className="w-[22%] whitespace-nowrap text-start">
                          {lowest === null ? (
                            <span className="text-gray">sem preço</span>
                          ) : (
                            <>
                              {material.variations.length > 1 && (
                                <span className="text-gray-500">
                                  a partir de{' '}
                                </span>
                              )}
                              {parseCurrencyToBrl(lowest)}
                              {material.unit !== 'un' && (
                                <span className="text-gray-500">
                                  /{material.unit}
                                </span>
                              )}
                            </>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            )}
          </div>
        </DialogBody>
        <DialogFooter className="sm:justify-between max-sm:flex-row max-sm:flex-wrap max-sm:justify-between">
          {/* A Composição fica só na grade de setores (31/12/2026) */}
          <Button
            type="button"
            variant="neutralOutline"
            LeftIcon={IconArrowLeft}
            onClick={() => {
              setSearch('')
              setStep('sectors')
            }}
          >
            Voltar
          </Button>
          <Button
            type="button"
            variant="neutralOutline"
            onClick={() => openChangeModal(false)}
          >
            Cancelar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
