'use client'

// React / Next
import { currentCountry } from '@/consts/country'
import { InfoHint } from '@/components/common/InfoHint'
import { useEffect, useMemo, useState } from 'react'

// UI
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogTitle,
  DialogFooter,
  DialogHeader,
  DialogContent,
  DialogDescription,
} from '@/components/ui/dialog'

// Components
import { ActionButton } from '@/components/common/ActionButton'
import { SelectBasic } from '@/components/common/form/FormSelect'

// Types
import type {
  Material,
  MaterialUnit,
  MaterialShape,
  MaterialAdvanced,
} from '../types'
import type { SheetFormat } from '@/app/(app-sidebar)/cadastros/papeis/types'

// Components
import {
  MaterialPriceFields,
  marginText,
  materialPriceOf,
} from './MaterialPriceFields'
import type { PriceForm } from '@/app/(app-sidebar)/precificacao/price'
import { getPricingParameters } from '@/actions/pricing'
import { usePermissions } from '@/hooks/usePermissions'
import { InactivateMaterialDialog } from './InactivateMaterialDialog'

// Actions
import {
  registerMaterial,
  updateMaterialPrice,
  updateMaterial,
  createMaterialVariations,
} from '@/actions/materials'

// Hooks / Store / Consts
import { assetUnitOptions } from '@/consts/assets'
import { materialUnitSymbol } from '@/consts/materials'
import { sheetFormatObj, sheetFormatOptions } from '@/consts/papers'
import { cn } from '@/lib/utils'
import { useSector } from '@/hooks/queries/useSector'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { FEATURES } from '@/consts/features'

// Third-party
import { toast } from 'sonner'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

// Icons
import { IconPlus, IconPencil } from '@tabler/icons-react'

const splitList = (value: string) =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)

// O valor da opção "Não é papel" na caixa do formato da folha
const NOT_PAPER = 'none'

const PAPER_SUBCATEGORY = 'Papéis'
const subcategories = [
  'Lonas',
  'Vinis',
  'Chapas',
  'Perfis',
  'Tintas',
  'Acabamentos',
  'Brindes',
  // O papel da gráfica tem a sua subcategoria (18/12/2026)
  PAPER_SUBCATEGORY,
].map((item) => ({ value: item, label: item }))

// Configuração avançada (MT-10.1): o formato diz quais referências o
// material tem. Perfil e chapa alimentam fórmulas, aproveitamento e plano de
// corte; os demais levam só o peso, e a lista cresce conforme a necessidade
const shapes: { value: MaterialShape; label: string }[] = [
  { value: 'OTHER', label: 'Sem medidas' },
  { value: 'PROFILE', label: 'Perfil, barra ou tubo' },
  { value: 'SHEET', label: 'Chapa, folha ou bobina' },
]

// O peso segue a unidade de venda do material (orientação do time,
// 03/10/2026): a lona por m², o perfil por metro, o ilhós por unidade
const weightUnitLabel: { [key: string]: string } = {
  M2: 'm²',
  M: 'metro',
  UN: 'unidade',
  LT: 'litro',
  L: 'litro',
  KM: 'km',
  HR: 'hora',
}

const BAD_COST = {
  success: false as const,
  message: 'Confira o custo: use só números, com vírgula ou ponto.',
  data: null,
}

const numberOrNull = (value: string) =>
  value.trim() === '' ? null : Number(value.replace(',', '.'))
// O separador decimal do país (vírgula no Brasil): é com ele que o valor
// fica escrito, digite a pessoa vírgula ou ponto (18/12/2026)
const DECIMAL =
  new Intl.NumberFormat(currentCountry().locale)
    .formatToParts(1.5)
    .find((part) => part.type === 'decimal')?.value || ','
const GROUP = DECIMAL === ',' ? '.' : ','

// O custo digitado aceita vírgula ou ponto: "0,58" e "0.58" valem. Com os
// dois juntos ("1.234,50"), o do país é o decimal e o outro, o de milhar
const moneyOrNull = (value: string) => {
  const clean = value.trim().replace(/\s|[A-Za-z$]/g, '')
  if (!clean) return null
  const normal =
    clean.includes(DECIMAL) && clean.includes(GROUP)
      ? clean.split(GROUP).join('').replace(DECIMAL, '.')
      : clean.replace(',', '.')
  const number = Number(normal)
  return Number.isFinite(number) && number >= 0 ? number : NaN
}
// Reais digitados para centavos, com até duas casas de fração de centavo (a
// folha de R$ 0,045 vira 4,5); em branco fica sem valor (e não zero)
const centsOrNull = (value: string) => {
  const number = moneyOrNull(value)
  return number === null || Number.isNaN(number)
    ? null
    : Math.round(number * 10000) / 100
}
// Centavos para o campo: com vírgula, duas casas quando o valor é redondo e
// até quatro quando tem fração de centavo
const moneyText = (cents: number | null | undefined) => {
  if (cents === null || cents === undefined) return ''
  const reais = cents / 100
  const whole = Math.abs(cents - Math.round(cents)) < 1e-6
  const out = whole ? reais.toFixed(2) : reais.toFixed(4).replace(/0{1,2}$/, '')
  return out.replace('.', DECIMAL)
}
// "0.045" digitado com ponto vira "0,045"; o que não é número fica como está
const tidyMoney = (value: string) => {
  const cents = centsOrNull(value)
  return cents === null ? value : moneyText(cents)
}
const text = (value: number | null | undefined) =>
  value === null || value === undefined ? '' : String(value)

interface Props {
  // Com o material informado, o mesmo formulário edita em vez de cadastrar
  material?: Material
  // Aberto de fora, sem o botão (a composição cadastra o material que falta
  // sem sair da tela, 20/11/2026): quem abre controla e recebe o cadastrado
  open?: boolean
  onOpenChange?: (open: boolean) => void
  defaultName?: string
  onCreated?: (material: Material) => void
}

// Marca e cor são variações (MT-2), cadastradas aqui, já no primeiro cadastro
// (Maicol, 31/12/2026: antes só na edição); espessura e
// tamanho viram materiais diferentes. Inativar e reativar também vivem aqui,
// num botão do rodapé (05/10/2026): a linha da lista fica com editar e R$.
export function NewMaterialModal({
  material,
  open: openFromOutside,
  onOpenChange,
  defaultName,
  onCreated,
}: Props) {
  const queryClient = useQueryClient()
  const isEdit = Boolean(material)
  const controlled = openFromOutside !== undefined
  const [openHere, setOpenHere] = useState(false)
  const open = controlled ? openFromOutside : openHere
  const setOpen = (next: boolean) =>
    controlled ? onOpenChange?.(next) : setOpenHere(next)
  // Material com histórico é inativado, não excluído; ao inativar, sai das
  // composições, com a lista e a confirmação no diálogo próprio
  const [statusOpen, setStatusOpen] = useState(false)
  // Variações novas: marca × cor, com o mesmo custo em cada combinação
  // (MT-3, MT-4). O preço sai depois, pelo R$ da lista
  const [brands, setBrands] = useState('')
  const [colors, setColors] = useState('')
  const [variationCost, setVariationCost] = useState('')
  const brandList = splitList(brands)
  const colorList = splitList(colors)
  // Só marcas, só cores ou as duas (Maicol, 31/12/2026)
  const combinations =
    brandList.length || colorList.length
      ? (brandList.length || 1) * (colorList.length || 1)
      : 0
  const [name, setName] = useState(material?.name || defaultName || '')
  // Aberto de fora com um nome (o que a pessoa buscou), o campo já vem com ele
  useEffect(() => {
    if (controlled && open && defaultName !== undefined) setName(defaultName)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  // O setor vem do cadastro de setores da empresa (os ativos; o do
  // material continua na lista mesmo se foi inativado depois)
  const { data: sectorList } = useSector()
  const [sectorId, setSectorId] = useState(material?.sectorId || '')
  const sectors = useMemo(
    () =>
      (sectorList || [])
        .filter((item) => item.isActive || item.id === material?.sectorId)
        .map((item) => ({ value: item.id, label: item.name })),
    [sectorList, material?.sectorId],
  )
  // O material novo sempre pergunta o setor (GP-47, item 9; achado 5 da
  // revisão do PRO): sem padrão, para o setor não sair errado sem ninguém ver
  const [subcategory, setSubcategory] = useState(
    material?.subcategory || subcategories[0].value,
  )
  const [unit, setUnit] = useState<MaterialUnit>(material?.unit || 'M2')
  const [cost, setCost] = useState(
    material?.cost ? moneyText(material.cost) : '',
  )
  const [directSale, setDirectSale] = useState(material?.directSale ?? false)
  const [productionMaterial, setProductionMaterial] = useState(
    material?.productionMaterial ?? true,
  )
  const [showAdvanced, setShowAdvanced] = useState(!!material?.advanced)
  const [shape, setShape] = useState<MaterialShape>(
    material?.advanced?.shape || 'OTHER',
  )
  const [adv, setAdv] = useState({
    x: text(material?.advanced?.x),
    y: text(material?.advanced?.y),
    barLength: text(material?.advanced?.barLength),
    width: text(material?.advanced?.width),
    height: text(material?.advanced?.height),
    weight: text(material?.advanced?.weight),
  })
  const [wholeSheets, setWholeSheets] = useState(
    material?.advanced?.wholeSheets !== false,
  )
  const setAdvField = (key: keyof typeof adv, value: string) =>
    setAdv((current) => ({ ...current, [key]: value }))
  // O papel (Papéis, GR-0): gramatura, formato da folha e área útil. Sem
  // formato, a folha é só uma chapa (ACM, PS). O padrão preenche a medida
  const [grammage, setGrammage] = useState(text(material?.grammage))
  const { hasFeature } = usePlanFeatures()
  const hasPaper = hasFeature(FEATURES.PRODUCTS.PAPER_REGISTER)
  const [sheetFormat, setSheetFormat] = useState<SheetFormat | ''>(
    material?.sheetFormat || '',
  )
  const [usable, setUsable] = useState({
    width: text(material?.usableWidth),
    height: text(material?.usableHeight),
  })
  // A área útil só aparece para quem informa (Maicol, 21/12/2026)
  const [usableOn, setUsableOn] = useState(
    !!(material?.usableWidth || material?.usableHeight),
  )
  const preset = sheetFormat ? sheetFormatObj[sheetFormat] : null
  const presetSize = !!preset?.width
  const pickFormat = (value: SheetFormat | '') => {
    setSheetFormat(value)
    // Com formato de folha o material é papel: vai para a subcategoria dele
    if (value) setSubcategory(PAPER_SUBCATEGORY)
    const size = value ? sheetFormatObj[value] : null
    if (size?.width)
      setAdv((current) => ({
        ...current,
        width: String(size.width),
        height: String(size.height),
      }))
  }
  const paper =
    showAdvanced && shape === 'SHEET'
      ? {
          grammage: numberOrNull(grammage),
          sheetFormat: sheetFormat || null,
          usableWidth: numberOrNull(usable.width),
          usableHeight: numberOrNull(usable.height),
        }
      : {}
  const advanced: MaterialAdvanced | undefined = showAdvanced
    ? {
        shape,
        x: numberOrNull(adv.x),
        y: numberOrNull(adv.y),
        barLength: numberOrNull(adv.barLength),
        width: numberOrNull(adv.width),
        height: numberOrNull(adv.height),
        weight: numberOrNull(adv.weight),
        ...(shape === 'SHEET' ? { wholeSheets } : {}),
      }
    : undefined

  // O preço de venda (ORG-16), a partir do PRO e para quem vê valores. O
  // material com variação tem o preço de cada uma, pelo R$ da lista
  const { hasAnyPermission } = usePermissions()
  const showPrice =
    hasFeature(FEATURES.COSTS.PRICING_CENTER) &&
    hasAnyPermission(['values:values:view']) &&
    !material?.variations.length
  const { data: parametersData, isLoading: isLoadingPrice } = useQuery({
    staleTime: Infinity,
    enabled: open && showPrice,
    queryKey: ['pricing-parameters'],
    queryFn: () => getPricingParameters(),
  })
  const parameters = parametersData?.data
  // Nulo enquanto ninguém mexe: vale o gravado ou, no material novo, a
  // margem desejada da empresa
  const [touchedPrice, setPriceForm] = useState<PriceForm | null>(null)
  const priceTouched = touchedPrice !== null
  const priceForm: PriceForm = touchedPrice ?? {
    rule: material?.price ? material.priceRule : 'VARIABLE',
    margin: material
      ? material.price
        ? marginText(material.desiredMargin)
        : ''
      : marginText(parameters?.desiredMargin || null),
    price: material?.price ? (material.price / 100).toFixed(2) : '',
  }
  const priceResult = materialPriceOf(priceForm, centsOrNull(cost), parameters)
  const priceToSave =
    showPrice && priceResult.price && centsOrNull(cost)
      ? {
          rule: priceResult.rule,
          price: priceResult.price,
          desiredMargin: priceResult.desiredMargin,
        }
      : null

  const { mutate, isPending } = useMutation({
    mutationFn: async () => {
      // Custo digitado que não é número: avisa, em vez de gravar em branco
      if (Number.isNaN(moneyOrNull(cost))) {
        return BAD_COST
      }
      const values = {
        name,
        sectorId,
        subcategory,
        unit,
        directSale,
        productionMaterial,
        cost: centsOrNull(cost),
        advanced,
        ...paper,
      }

      if (material) {
        const updated = await updateMaterial({ id: material.id, ...values })
        if (!updated.success || !priceToSave || !priceTouched) return updated
        const priced = await updateMaterialPrice({
          materialId: material.id,
          ...priceToSave,
        })
        return priced.success
          ? updated
          : { ...updated, pending: priced.message }
      }

      return registerMaterial({
        values,
        brands: brandList,
        colors: colorList,
        pricing: priceToSave,
      })
    },
    onSuccess: (response) => {
      if (!response.success) return toast.error(response.message)

      const pending = 'pending' in response ? response.pending : ''
      if (pending) toast.error(pending)
      else toast.success(isEdit ? 'Material atualizado' : 'Material cadastrado')
      queryClient.invalidateQueries({ queryKey: ['materials'] })
      // A composição e o processo leem os materiais pela lista de recursos
      queryClient.invalidateQueries({ queryKey: ['assembly-resources'] })
      queryClient.invalidateQueries({ queryKey: ['process-resources'] })
      if (!isEdit && response.data) onCreated?.(response.data)

      if (!isEdit) {
        setName('')
        setCost('')
        setBrands('')
        setColors('')
        setPriceForm(null)
      }

      setOpen(false)
    },
    onError: () =>
      toast.error(
        isEdit
          ? 'Erro ao atualizar o material'
          : 'Erro ao cadastrar o material',
      ),
  })

  const { mutate: addVariations, isPending: isAddingVariations } = useMutation({
    mutationFn: () =>
      createMaterialVariations({
        materialId: material?.id || '',
        brands: brandList,
        colors: colorList,
        cost: centsOrNull(variationCost),
        // O preço vem depois, pelo modal de precificação (MT-3)
        price: null,
      }),
    onSuccess: (response) => {
      if (!response.success) return toast.error(response.message)

      toast.success(
        `${response.data} ${response.data === 1 ? 'variação criada' : 'variações criadas'}`,
      )
      setBrands('')
      setColors('')
      setVariationCost('')
      queryClient.invalidateQueries({ queryKey: ['materials'] })
    },
    onError: () => toast.error('Erro ao criar as variações'),
  })

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {controlled ? null : isEdit ? (
        <ActionButton
          Icon={IconPencil}
          tooltip={`Editar ${material?.name}`}
          onClick={() => setOpen(true)}
        />
      ) : (
        <Button LeftIcon={IconPlus} onClick={() => setOpen(true)}>
          Novo material
        </Button>
      )}
      {/* Com o quadro de precificação ao lado do resumo, a janela tem a
          largura da "Editar precificação" */}
      <DialogContent
        className={showPrice ? 'sm:max-w-[960px]' : 'sm:max-w-[640px]'}
      >
        <DialogHeader>
          <div className="flex items-center gap-4">
            <DialogTitle>
              {isEdit ? 'Editar material' : 'Novo material'}
            </DialogTitle>
            <DialogDescription className="sr-only">
              Cadastre o insumo usado na composição dos produtos.
            </DialogDescription>
          </div>
        </DialogHeader>
        <DialogBody className="space-y-5">
          {/* Os campos usam o mesmo rótulo e se alinham pela base (Maicol,
              20/12/2026): o asterisco e o rótulo montado à mão deixavam
              Setor e Unidade fora da linha dos vizinhos */}
          <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-2">
            <div className="flex flex-col md:col-span-2">
              <Label htmlFor="material-name" className="mb-2" requiredMark>
                Nome
              </Label>
              <Input
                id="material-name"
                value={name}
                placeholder="Ex.: Lona 440"
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <SelectBasic
              name="sector"
              label="Setor"
              requiredMark
              placeholder="Escolha o setor"
              value={sectorId}
              onChange={setSectorId}
              options={sectors}
            />
            <SelectBasic
              name="subcategory"
              label="Subcategoria"
              value={subcategory}
              onChange={setSubcategory}
              options={subcategories}
            />
            <SelectBasic
              name="unit"
              label="Unidade"
              value={unit}
              onChange={(value) => setUnit(value as MaterialUnit)}
              options={assetUnitOptions}
            />
            <div className="flex flex-col">
              <Label htmlFor="material-cost" className="mb-2">
                {/* O papel é comprado e contado por folha (18/12/2026) */}
                {sheetFormat ? 'Custo por folha' : 'Custo por unidade'}
              </Label>
              <Input
                id="material-cost"
                inputMode="decimal"
                placeholder="0,00"
                startAdornment={<span className="text-sm">R$</span>}
                value={cost}
                onChange={(event) => setCost(event.target.value)}
                // Ao sair do campo, o valor fica escrito do jeito certo
                onBlur={() => setCost((current) => tidyMoney(current))}
              />
            </div>
          </div>

          {/* Espera os encargos: sem eles a margem sairia errada */}
          {showPrice && !isLoadingPrice && (
            <MaterialPriceFields
              form={priceForm}
              onChange={setPriceForm}
              cost={centsOrNull(cost)}
              parameters={parameters}
              unit={materialUnitSymbol(unit)}
            />
          )}

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-4 rounded-lg border border-gray-200 px-4 py-3">
              <div className="flex items-center gap-1.5">
                <p className="text-sm font-medium">Venda direta</p>
                <InfoHint title="Venda direta">
                  <p>
                    Ligada, o material aparece na busca do orçamento e pode ser
                    vendido sozinho, como revenda (uma chapa, um rolo de
                    adesivo).
                  </p>
                </InfoHint>
              </div>
              <Switch
                checked={directSale}
                onCheckedChange={setDirectSale}
                aria-label="Venda direta"
              />
            </div>
            <div className="flex items-center justify-between gap-4 rounded-lg border border-gray-200 px-4 py-3">
              <div className="flex items-center gap-1.5">
                <p className="text-sm font-medium">Material de produção</p>
                <InfoHint title="Material de produção">
                  <p>
                    Ligada, o material pode ser escolhido na composição dos
                    produtos e dos processos, e entra no custo deles.
                  </p>
                </InfoHint>
              </div>
              <Switch
                checked={productionMaterial}
                onCheckedChange={setProductionMaterial}
                aria-label="Material de produção"
              />
            </div>
          </div>

          {/* Variações (MT-2, MT-3, MT-4): cadastro aqui, custo e preço de
              cada combinação pelo R$ da lista. No material novo, são criadas
              junto com ele, com o custo informado acima */}
          <div className="space-y-3 rounded-lg border border-gray-200 p-3">
            <div className="flex items-center gap-1.5">
              <p className="text-sm font-medium">Variações</p>
              <InfoHint title="Variações do material">
                <p>
                  Digite as marcas e as cores separadas por vírgula. Pode ser só
                  a marca, só a cor ou as duas: com as duas, o sistema cria uma
                  variação para cada combinação.
                </p>
                <p>
                  Exemplo: marcas 3M, Oracal e cores branco, preto criam quatro
                  variações.
                </p>
                <p>
                  Na venda, aparecem os campos de marca e de cor para o vendedor
                  escolher.
                </p>
              </InfoHint>
            </div>
            {material && material.variations.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {material.variations.map((variation) => (
                  <Badge key={variation.id} variant="neutralLight">
                    {[variation.brand, variation.color]
                      .filter(Boolean)
                      .join(' · ')}
                  </Badge>
                ))}
              </div>
            )}
            <div
              className={cn(
                'grid grid-cols-1 gap-3 md:items-end',
                isEdit ? 'md:grid-cols-3' : 'md:grid-cols-2',
              )}
            >
              <div className="space-y-1.5">
                <label htmlFor="brands" className="text-sm font-medium">
                  Marcas
                </label>
                <Input
                  id="brands"
                  value={brands}
                  placeholder="Marca X, Marca Y"
                  onChange={(event) => setBrands(event.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="colors" className="text-sm font-medium">
                  Cores
                </label>
                <Input
                  id="colors"
                  value={colors}
                  placeholder="Branca, Preta"
                  onChange={(event) => setColors(event.target.value)}
                />
              </div>
              {isEdit && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="variation-cost"
                    className="text-sm font-medium"
                  >
                    Custo por combinação
                  </label>
                  <Input
                    id="variation-cost"
                    inputMode="decimal"
                    placeholder="0,00"
                    startAdornment={<span className="text-sm">R$</span>}
                    value={variationCost}
                    onChange={(event) => setVariationCost(event.target.value)}
                    onBlur={() =>
                      setVariationCost((current) => tidyMoney(current))
                    }
                  />
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-gray">
                {combinations > 0
                  ? brandList.length && colorList.length
                    ? `Serão criadas ${combinations} combinações (${brandList.length} marcas × ${colorList.length} cores).`
                    : `Variações que serão criadas: ${combinations}.`
                  : isEdit
                    ? 'Custo e preço de cada combinação ficam no R$ da lista.'
                    : 'Opcional. Espessuras e tamanhos diferentes são materiais diferentes.'}
              </p>
              {isEdit && (
                <Button
                  type="button"
                  variant="neutralOutline"
                  LeftIcon={IconPlus}
                  isLoading={isAddingVariations}
                  disabled={!combinations || !variationCost}
                  onClick={() => addVariations()}
                >
                  Cadastrar variações
                </Button>
              )}
            </div>
          </div>

          {/* Configuração avançada (MT-10.1, 03/10/2026): X é a primeira
              medida do catálogo e Y a segunda; a fórmula da composição lê
              "linha · X" e "linha · Y" do material escolhido. O peso é por
              unidade de venda do material */}
          <div className="!mt-3 space-y-3 rounded-lg border border-gray-200 px-4 py-3">
            <div className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5">
                <span className="block text-sm font-medium">
                  Configuração avançada
                </span>
                <InfoHint title="Configuração avançada">
                  <p>
                    O formato do material (chapa, rolo, folha, perfil), as
                    medidas e o peso.
                  </p>
                  <p>
                    As fórmulas da composição, o aproveitamento da chapa ou da
                    folha e o plano de corte usam essas informações. Sem elas, o
                    material é cobrado só pela quantidade.
                  </p>
                </InfoHint>
              </span>
              <Switch
                checked={showAdvanced}
                onCheckedChange={setShowAdvanced}
                aria-label="Configuração avançada"
              />
            </div>
            {showAdvanced && (
              <div className="space-y-3">
                <SelectBasic
                  name="shape"
                  label="Formato"
                  value={shape}
                  onChange={(value) => setShape(value as MaterialShape)}
                  options={shapes}
                />
                {shape === 'PROFILE' && (
                  <>
                    <div className="flex items-center gap-1.5 text-sm text-gray-700">
                      Medidas do perfil
                      <InfoHint title="Medidas do perfil (X e Y)">
                        <p>
                          Informe como está no catálogo do fornecedor: num
                          perfil 50 × 30, X é 50 e Y é 30.
                        </p>
                        <p>
                          Qual dos dois lados entra na conta é escolhido na
                          fórmula da composição.
                        </p>
                      </InfoHint>
                    </div>
                    <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                      <div className="space-y-1.5">
                        <label htmlFor="adv-x" className="text-sm font-medium">
                          X (mm)
                        </label>
                        <Input
                          id="adv-x"
                          type="number"
                          min={0}
                          value={adv.x}
                          onChange={(event) =>
                            setAdvField('x', event.target.value)
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label htmlFor="adv-y" className="text-sm font-medium">
                          Y (mm)
                        </label>
                        <Input
                          id="adv-y"
                          type="number"
                          min={0}
                          value={adv.y}
                          onChange={(event) =>
                            setAdvField('y', event.target.value)
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label
                          htmlFor="adv-bar"
                          className="text-sm font-medium"
                        >
                          Barra (mm)
                        </label>
                        <Input
                          id="adv-bar"
                          type="number"
                          min={0}
                          placeholder="6000"
                          value={adv.barLength}
                          onChange={(event) =>
                            setAdvField('barLength', event.target.value)
                          }
                        />
                      </div>
                    </div>
                  </>
                )}
                {shape === 'SHEET' && (
                  <>
                    {/* O papel só para quem trabalha com gráfica (Maicol,
                        27/11/2026): a chapa de ACM não pergunta formato de
                        papel nem gramatura */}
                    {hasPaper && (
                      <div className="grid grid-cols-2 gap-3">
                        <SelectBasic
                          name="sheet-format"
                          label="Formato da folha (papel)"
                          // A opção vazia quebrava a janela: a caixa de
                          // escolha não aceita valor em branco (18/12/2026)
                          options={[
                            { value: NOT_PAPER, label: 'Não é papel' },
                            ...sheetFormatOptions,
                          ]}
                          value={sheetFormat || NOT_PAPER}
                          onChange={(value) =>
                            pickFormat(
                              !value || value === NOT_PAPER
                                ? ''
                                : (value as SheetFormat),
                            )
                          }
                        />
                        <div className="space-y-1.5">
                          <label
                            htmlFor="adv-grammage"
                            className="text-sm font-medium"
                          >
                            Gramatura (g/m²)
                          </label>
                          <Input
                            id="adv-grammage"
                            type="number"
                            min={1}
                            step={1}
                            disabled={!sheetFormat}
                            value={grammage}
                            onChange={(event) =>
                              setGrammage(event.target.value)
                            }
                          />
                        </div>
                      </div>
                    )}
                    {/* No papel de formato padrão a medida já está no
                        formato: os campos só aparecem no personalizado e na
                        chapa (Maicol, 20/12/2026) */}
                    {!presetSize && (
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <label
                            htmlFor="adv-w"
                            className="text-sm font-medium"
                          >
                            Largura (mm)
                          </label>
                          <Input
                            id="adv-w"
                            type="number"
                            min={0}
                            disabled={presetSize}
                            value={adv.width}
                            onChange={(event) =>
                              setAdvField('width', event.target.value)
                            }
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label
                            htmlFor="adv-h"
                            className="text-sm font-medium"
                          >
                            Altura (mm)
                          </label>
                          <Input
                            id="adv-h"
                            type="number"
                            min={0}
                            disabled={presetSize}
                            value={adv.height}
                            onChange={(event) =>
                              setAdvField('height', event.target.value)
                            }
                          />
                        </div>
                      </div>
                    )}
                    {/* GR-2: a área útil do papel, descontada a borda que a
                        impressora não imprime; vazia = a folha inteira */}
                    {sheetFormat && (
                      <label className="flex items-start justify-between gap-4">
                        <span className="flex items-center gap-1.5">
                          <span className="block text-sm font-medium">
                            Área útil
                          </span>
                          <InfoHint title="Área útil">
                            <p>
                              A parte da folha que a impressora imprime de
                              verdade. Ligue se ela deixa uma borda sem
                              imprimir; desligado, vale a folha inteira.
                            </p>
                          </InfoHint>
                        </span>
                        <Switch
                          aria-label="Informar a área útil"
                          checked={usableOn}
                          onCheckedChange={(next) => {
                            setUsableOn(next)
                            if (!next) setUsable({ width: '', height: '' })
                          }}
                        />
                      </label>
                    )}
                    {sheetFormat && usableOn && (
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <label
                            htmlFor="adv-uw"
                            className="text-sm font-medium"
                          >
                            Largura útil (mm)
                          </label>
                          <Input
                            id="adv-uw"
                            type="number"
                            min={0}
                            placeholder="A folha inteira"
                            value={usable.width}
                            onChange={(event) =>
                              setUsable((current) => ({
                                ...current,
                                width: event.target.value,
                              }))
                            }
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label
                            htmlFor="adv-uh"
                            className="text-sm font-medium"
                          >
                            Altura útil (mm)
                          </label>
                          <Input
                            id="adv-uh"
                            type="number"
                            min={0}
                            placeholder="A folha inteira"
                            value={usable.height}
                            onChange={(event) =>
                              setUsable((current) => ({
                                ...current,
                                height: event.target.value,
                              }))
                            }
                          />
                        </div>
                      </div>
                    )}
                    {/* AP-4 (05/10/2026): o padrão da cobrança fica no
                      material; a etapa do produto pode trocar */}
                    <label className="flex items-start justify-between gap-4">
                      <span className="flex items-center gap-1.5">
                        <span className="block text-sm font-medium">
                          Cobrar a folha inteira
                        </span>
                        <InfoHint title="Cobrar a folha inteira">
                          <p>
                            Ligado, o orçamento cobra a folha ou chapa inteira,
                            mesmo que o trabalho use só uma parte.
                          </p>
                          <p>
                            Desligado, cobra só a parte usada, como é comum no
                            ACM, em que a sobra volta para o estoque.
                          </p>
                          <p>Cada etapa do produto pode trocar essa escolha.</p>
                        </InfoHint>
                      </span>
                      <Switch
                        checked={wholeSheets}
                        onCheckedChange={setWholeSheets}
                        aria-label="Cobrar a folha inteira"
                      />
                    </label>
                  </>
                )}
                {/* O papel não usa peso: some para não pedir o que não se
                    usa (18/12/2026) */}
                {unit !== 'KG' && !sheetFormat && (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="adv-weight"
                        className="text-sm font-medium"
                      >
                        Peso por {weightUnitLabel[unit as string] || 'unidade'}{' '}
                        (kg)
                      </label>
                      <Input
                        id="adv-weight"
                        type="number"
                        min={0}
                        step="0.001"
                        value={adv.weight}
                        onChange={(event) =>
                          setAdvField('weight', event.target.value)
                        }
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </DialogBody>
        <DialogFooter className="sm:justify-between">
          <div>
            {isEdit && material && (
              <Button
                type="button"
                variant={material.active ? 'errorOutline' : 'successOutline'}
                onClick={() => setStatusOpen(true)}
              >
                {material.active ? 'Inativar' : 'Reativar'}
              </Button>
            )}
          </div>
          <div className="flex gap-4">
            <DialogClose asChild>
              <Button type="button" variant="neutralOutline">
                Cancelar
              </Button>
            </DialogClose>
            <Button
              isLoading={isPending}
              disabled={
                !name ||
                !sectorId ||
                (showPrice && (isLoadingPrice || !!priceResult.problem))
              }
              onClick={() => mutate()}
            >
              {isEdit ? 'Salvar' : 'Cadastrar material'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
      {isEdit && material && (
        <InactivateMaterialDialog
          material={material}
          open={statusOpen}
          onOpenChange={setStatusOpen}
          onDone={() => setOpen(false)}
        />
      )}
    </Dialog>
  )
}
