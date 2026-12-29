'use client'

// Complementos do produto (Maicol, 20/12/2026). É o acabamento do legado com
// outro nome, porque serve a mais do que acabamento (pedágio na instalação,
// hospedagem): o que se acrescenta ao item depois de lançado, como uma
// segunda etapa. A regra alinhada com ele:
//
// - o complemento é criado dentro do produto, fica salvo e pode ser
//   acrescentado em outros produtos (no legado ele era ligado ao setor, e a
//   tela oferecia ilhós para um banner em adesivo);
// - é um registro só: mudou o preço, muda em todos os produtos que usam;
// - o preço é tabelado como o do produto, inclusive por quantidade;
// - sem custo aqui: no PRO o mesmo complemento ganha composição, e o custo
//   aparece ao lado do preço que já era cobrado.

import { useState } from 'react'

// UI
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ICON_SIZE } from '@/components/ui/icon'

// Components
import { InfoHint } from '@/components/common/InfoHint'
import { ActionButton } from '@/components/common/ActionButton'
import { PermissionGate } from '@/components/common/PermissionGate'
import { SelectBasic } from '@/components/common/form/FormSelect'
import {
  convertRawToUnitCost,
  convertUnitCostToRaw,
} from '@/components/common/form/global-inputs/products/UnitCostInput'
import { PriceTableDialog } from './PriceTableDialog'
import { ComplementFormatPriceDialog } from './ComplementFormatPriceDialog'

// Actions / Hooks
import {
  createComplement,
  getAllComplements,
  getProductComplements,
  saveProductComplements,
  updateComplement,
  type Complement,
} from '@/actions/product-complements'
import { useSector } from '@/hooks/queries/useSector'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { FEATURES } from '@/consts/features'

// Libs
import { formatCurrencyToBrl } from '@/lib/utils'

// Third-party
import { toast } from 'sonner'
import { useQuery, useQueryClient } from '@tanstack/react-query'

// Icons
import {
  IconChevronDown,
  IconPencil,
  IconPlus,
  IconDimensions,
  IconTable,
  IconTrash,
} from '@tabler/icons-react'

const EDIT = ['product_settings:products:edit']
const VALUES = ['values:values:view']

// Como o complemento é cobrado: as mesmas unidades de venda do produto
const UNITS: { value: string; label: string; short: string }[] = [
  { value: 'UNITY', label: 'Unidade (un)', short: 'un' },
  { value: 'AREA', label: 'Metro quadrado (m²)', short: 'm²' },
  { value: 'LENGTH', label: 'Metro linear (m)', short: 'm' },
  { value: 'DURATION', label: 'Tempo (h)', short: 'h' },
  { value: 'DISTANCE', label: 'Distância (km)', short: 'km' },
  { value: 'WEIGHT', label: 'Peso (kg)', short: 'kg' },
  { value: 'CAPACITY', label: 'Litro (l)', short: 'l' },
]
const unitShort = (unitKind: string) =>
  UNITS.find((unit) => unit.value === unitKind)?.short ?? 'un'

const priceText = (complement: Complement) =>
  complement.unitPrice === null
    ? 'Sem preço'
    : `${formatCurrencyToBrl(complement.unitPrice)} por ${unitShort(complement.unitKind)}`

type Form = {
  id?: string
  name: string
  // A etapa de produção; NO_STAGE quando não passa pela produção
  stage: string
  unitKind: string
  price: string
  followsItem: boolean
}

// O complemento que não vai à produção: um pedágio, uma hospedagem
const NO_STAGE = 'none'

const toCents = (text: string) => {
  const value = Number(text.trim().replace(/\./g, '').replace(',', '.'))
  return text.trim() !== '' && Number.isFinite(value) && value >= 0
    ? Math.round(value * 100)
    : null
}

interface Props {
  productId: string
  // O grupo e o setor do produto: o complemento novo nasce neles
  categoryId: string
  sectorId: string
}

export function ProductComplements({ productId, categoryId, sectorId }: Props) {
  const queryClient = useQueryClient()
  const { data: sectors } = useSector()
  const { data: linked = [] } = useQuery({
    queryKey: ['product-complements', productId],
    queryFn: () => getProductComplements(productId),
  })
  const { data: all = [] } = useQuery({
    queryKey: ['complements'],
    queryFn: () => getAllComplements(),
  })

  // As etapas de produção da empresa: os setores produtivos ativos
  const stageOptions = [
    ...(sectors || [])
      .filter(
        (sector) =>
          sector.isActive &&
          (sector.kind === 'PRODUCTION' ||
            (sector as { isProductionStage?: boolean }).isProductionStage),
      )
      .map((sector) => ({ value: sector.id, label: sector.name })),
    { value: NO_STAGE, label: 'Não passa pela produção' },
  ]

  const [picked, setPicked] = useState<string[]>([])
  const [pickerOpen, setPickerOpen] = useState(false)
  const [form, setForm] = useState<Form | null>(null)
  const [saving, setSaving] = useState(false)
  const [tableOf, setTableOf] = useState<Complement | null>(null)
  // O preço por tamanho da folha (23/12/2026): só onde há cadastro de papéis
  const [formatOf, setFormatOf] = useState<Complement | null>(null)
  const { hasFeature } = usePlanFeatures()
  const hasPapers = hasFeature(FEATURES.PRODUCTS.PAPER_REGISTER)

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['product-complements'] })
    queryClient.invalidateQueries({ queryKey: ['complements'] })
  }

  const linkedIds = linked.map((item) => item.id)
  const free = all.filter((item) => !linkedIds.includes(item.id))

  const saveLinks = async (complementIds: string[], message: string) => {
    setSaving(true)
    const res = await saveProductComplements({ productId, complementIds })
    setSaving(false)
    if (!res.success) {
      toast.error(res.message || 'Não foi possível gravar os complementos.')
      return false
    }
    toast.success(message)
    refresh()
    return true
  }

  const addPicked = async () => {
    const ids = free
      .filter((item) => picked.includes(item.id))
      .map((item) => item.id)
    if (!ids.length) return
    setPicked([])
    await saveLinks(
      [...linkedIds, ...ids],
      ids.length === 1
        ? 'Complemento acrescentado ao produto'
        : 'Complementos acrescentados ao produto',
    )
  }

  const openNew = () =>
    setForm({
      name: '',
      stage: stageOptions.some((option) => option.value === sectorId)
        ? sectorId
        : NO_STAGE,
      unitKind: 'UNITY',
      price: '',
      followsItem: true,
    })

  const openEdit = (complement: Complement) =>
    setForm({
      id: complement.id,
      name: complement.name,
      stage: complement.stageSectorId ?? NO_STAGE,
      unitKind: complement.unitKind,
      price:
        complement.unitPrice === null
          ? ''
          : (complement.unitPrice / 100).toFixed(2).replace('.', ','),
      followsItem: complement.followsItem,
    })

  const saveForm = async () => {
    if (!form) return
    const name = form.name.trim()
    if (!name) {
      toast.error('Dê um nome ao complemento.')
      return
    }
    const cents = toCents(form.price)
    if (cents === null) {
      toast.error('Informe o preço de venda do complemento.')
      return
    }
    const values = {
      name,
      // Sem etapa, o cadastro fica no setor do produto em que ele nasce
      sectorId: form.stage === NO_STAGE ? sectorId : form.stage,
      stageSectorId: form.stage === NO_STAGE ? null : form.stage,
      unitKind: form.unitKind,
      rawUnitCost: convertUnitCostToRaw(form.unitKind, cents),
      followsItem: form.followsItem,
    }
    setSaving(true)
    if (form.id) {
      const res = await updateComplement({ id: form.id, values })
      setSaving(false)
      if (!res.success) {
        toast.error(res.message || 'Não foi possível gravar o complemento.')
        return
      }
      toast.success('Complemento atualizado')
      setForm(null)
      refresh()
      return
    }
    const created = await createComplement({ values, categoryId })
    const id = created.success
      ? (created.data as { id?: string } | undefined)?.id
      : undefined
    if (!id) {
      setSaving(false)
      toast.error(created.message || 'Não foi possível criar o complemento.')
      return
    }
    setForm(null)
    // O complemento novo já entra neste produto
    await saveLinks([...linkedIds, id], 'Complemento criado e acrescentado')
  }

  return (
    <TooltipProvider>
      <div className="w-full space-y-3">
        <div className="flex items-center gap-1.5">
          <h4 className="type-card-title">Complementos</h4>
          <InfoHint title="Complementos">
            <p>
              O que pode ser acrescentado a este produto depois de lançado no
              pedido: um acabamento, um serviço a mais, uma despesa cobrada à
              parte.
            </p>
            <p>
              Crie o complemento aqui ou acrescente um que já existe. O mesmo
              complemento serve a vários produtos, e o preço dele é um só.
            </p>
            <p>
              No pedido, ao concluir o item, o vendedor marca os complementos
              que quer.
            </p>
          </InfoHint>
        </div>

        {linked.length > 0 && (
          <div className="divide-y divide-gray-100 rounded-lg border border-gray-200">
            {linked.map((complement) => (
              <div
                key={complement.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-gray-900">
                    {complement.name}
                  </p>
                  <p className="text-xs text-gray">
                    {complement.stage ?? 'Não passa pela produção'}
                    {' · '}
                    <PermissionGate
                      permissions={VALUES}
                      fallback={<span>••••••</span>}
                    >
                      {priceText(complement)}
                    </PermissionGate>
                    {complement.hasTiers ? ' · tabelado por quantidade' : ''}
                    {complement.hasFormatPrices
                      ? ' · tabelado por tamanho'
                      : ''}
                    {complement.usedIn > 1
                      ? ` · em ${complement.usedIn} produtos`
                      : ''}
                  </p>
                </div>
                <PermissionGate permissions={EDIT}>
                  <div className="flex gap-1">
                    <ActionButton
                      Icon={IconTable}
                      variant="ghost"
                      tooltip={`Preço por quantidade de ${complement.name}`}
                      onClick={() => setTableOf(complement)}
                    />
                    {hasPapers && (
                      <ActionButton
                        Icon={IconDimensions}
                        variant="ghost"
                        tooltip={`Preço por tamanho da folha de ${complement.name}`}
                        onClick={() => setFormatOf(complement)}
                      />
                    )}
                    <ActionButton
                      Icon={IconPencil}
                      variant="ghost"
                      tooltip={`Editar ${complement.name}`}
                      onClick={() => openEdit(complement)}
                    />
                    <ActionButton
                      Icon={IconTrash}
                      variant="errorGhost"
                      tooltip={`Tirar ${complement.name} deste produto`}
                      onClick={() =>
                        saveLinks(
                          linkedIds.filter((id) => id !== complement.id),
                          'Complemento tirado deste produto',
                        )
                      }
                    />
                  </div>
                </PermissionGate>
              </div>
            ))}
          </div>
        )}

        <PermissionGate permissions={EDIT}>
          <fieldset
            disabled={saving}
            className="flex flex-wrap items-end gap-3"
          >
            {free.length > 0 && (
              <>
                <div className="min-w-[240px] flex-1 space-y-1.5">
                  <Popover
                    open={pickerOpen}
                    onOpenChange={(next) => {
                      setPickerOpen(next)
                      // Os marcados entram ao fechar a lista (Maicol,
                      // 21/12/2026): com o Acrescentar ao lado, quem marcava
                      // e salvava o produto ficava sem os complementos
                      if (!next) addPicked()
                    }}
                  >
                    <PopoverTrigger asChild>
                      <button
                        id="product-complement-picker"
                        type="button"
                        aria-haspopup="listbox"
                        aria-expanded={pickerOpen}
                        className="flex h-[var(--campo-h)] w-full items-center justify-between gap-2 rounded border border-gray-300 border-b-gray-600 bg-white px-2.5 text-left text-[length:var(--campo-texto)]"
                      >
                        <span
                          className={
                            picked.length ? 'text-gray-900' : 'text-gray-500'
                          }
                        >
                          {picked.length === 0
                            ? 'Escolha os complementos já cadastrados'
                            : picked.length === 1
                              ? '1 complemento marcado'
                              : `${picked.length} complementos marcados`}
                        </span>
                        <IconChevronDown
                          aria-hidden
                          size={ICON_SIZE.sm}
                          className="shrink-0 text-gray-500"
                        />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent
                      align="start"
                      className="max-h-[320px] w-[var(--radix-popover-trigger-width)] min-w-[280px] overflow-y-auto p-1"
                    >
                      <div
                        role="listbox"
                        aria-multiselectable
                        aria-label="Complementos"
                      >
                        {free.map((complement) => (
                          <label
                            key={complement.id}
                            className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm text-gray-800 hover:bg-gray-50"
                          >
                            <Checkbox
                              checked={picked.includes(complement.id)}
                              onCheckedChange={(on) =>
                                setPicked((current) =>
                                  on
                                    ? [...current, complement.id]
                                    : current.filter(
                                        (id) => id !== complement.id,
                                      ),
                                )
                              }
                            />
                            <span className="min-w-0 flex-1 truncate">
                              {complement.name}
                            </span>
                            <span className="text-xs text-gray">
                              {complement.stage ?? 'Sem etapa'}
                            </span>
                          </label>
                        ))}
                      </div>
                      <div className="sticky bottom-0 flex justify-end border-t border-gray-200 bg-white p-2">
                        <Button
                          type="button"
                          size="sm"
                          disabled={picked.length === 0}
                          onClick={() => {
                            setPickerOpen(false)
                            addPicked()
                          }}
                        >
                          Salvar
                        </Button>
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
              </>
            )}
            <Button
              type="button"
              variant="neutralOutline"
              LeftIcon={IconPlus}
              onClick={openNew}
            >
              Novo complemento
            </Button>
          </fieldset>
        </PermissionGate>
      </div>

      <Dialog open={!!form} onOpenChange={(open) => !open && setForm(null)}>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>
              {form?.id ? 'Editar complemento' : 'Novo complemento'}
            </DialogTitle>
            <DialogDescription>
              {form?.id
                ? 'A mudança vale para todos os produtos que oferecem este complemento.'
                : 'Fica salvo para acrescentar também em outros produtos.'}
            </DialogDescription>
          </DialogHeader>
          {form && (
            <DialogBody className="space-y-4">
              <div className="flex flex-col">
                <Label htmlFor="complement-name" className="mb-2" requiredMark>
                  Nome
                </Label>
                <Input
                  id="complement-name"
                  autoComplete="off"
                  placeholder="Ex.: Laminação fosca, Ilhós, Pedágio"
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                />
              </div>
              <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2">
                <SelectBasic
                  name="complement-stage"
                  label="Etapa de produção"
                  labelSuffix={
                    <InfoHint title="Etapa de produção">
                      <p>
                        Escolha o setor que faz este complemento. No pedido
                        aprovado, ele entra na produção desse setor.
                      </p>
                      <p>
                        Escolha Não passa pela produção quando é só uma
                        cobrança, como um pedágio ou uma hospedagem.
                      </p>
                    </InfoHint>
                  }
                  options={stageOptions}
                  value={form.stage}
                  onChange={(value) =>
                    setForm({ ...form, stage: String(value) })
                  }
                />
                <SelectBasic
                  name="complement-unit"
                  label="Como cobra"
                  options={UNITS.map(({ value, label }) => ({ value, label }))}
                  value={form.unitKind}
                  onChange={(value) =>
                    setForm({ ...form, unitKind: String(value) })
                  }
                />
              </div>
              <PermissionGate permissions={VALUES}>
                <div className="flex flex-col sm:w-1/2 sm:pr-2">
                  <Label
                    htmlFor="complement-price"
                    className="mb-2"
                    requiredMark
                  >
                    {`Preço de venda por ${unitShort(form.unitKind)}`}
                  </Label>
                  <Input
                    id="complement-price"
                    inputMode="decimal"
                    placeholder="0,00"
                    startAdornment={<span className="text-sm">R$</span>}
                    value={form.price}
                    onChange={(event) =>
                      setForm({ ...form, price: event.target.value })
                    }
                  />
                </div>
              </PermissionGate>
              <div className="flex items-center justify-between gap-4 rounded-lg border border-gray-200 px-4 py-3">
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-medium">
                    Usar a medida e a quantidade do item
                  </p>
                  <InfoHint title="Medida e quantidade do item">
                    <p>
                      Ligado, o complemento entra com a mesma medida e a mesma
                      quantidade do item em que foi acrescentado.
                    </p>
                    <p>
                      Desligue quando o vendedor informa a quantidade no pedido,
                      como num pedágio ou numa diária.
                    </p>
                  </InfoHint>
                </div>
                <Switch
                  checked={form.followsItem}
                  onCheckedChange={(on) =>
                    setForm({ ...form, followsItem: on })
                  }
                  aria-label="Usar a medida e a quantidade do item"
                />
              </div>
            </DialogBody>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setForm(null)}
            >
              Cancelar
            </Button>
            <Button type="button" isLoading={saving} onClick={saveForm}>
              {form?.id ? 'Salvar complemento' : 'Criar complemento'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {tableOf && (
        <PriceTableDialog
          open
          onOpenChange={(open) => {
            if (!open) {
              setTableOf(null)
              refresh()
            }
          }}
          productId={tableOf.id}
          productName={tableOf.name}
          basePriceCents={
            tableOf.unitPrice === null
              ? 0
              : convertRawToUnitCost('UNITY', tableOf.unitPrice)
          }
        />
      )}
      {formatOf && (
        <ComplementFormatPriceDialog
          open
          onOpenChange={(open) => {
            if (!open) {
              setFormatOf(null)
              refresh()
            }
          }}
          complementId={formatOf.id}
          complementName={formatOf.name}
          basePriceCents={formatOf.unitPrice}
          unit={unitShort(formatOf.unitKind)}
        />
      )}
    </TooltipProvider>
  )
}
