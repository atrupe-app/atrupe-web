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
import { Checkbox } from '@/components/ui/checkbox'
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
import {
  convertRawToUnitCost,
  convertUnitCostToRaw,
} from '@/components/common/form/global-inputs/products/UnitCostInput'
import { PriceTableDialog } from './PriceTableDialog'
import { ComplementFormatPriceDialog } from './ComplementFormatPriceDialog'
import {
  COMPLEMENT_EDIT,
  COMPLEMENT_VALUES,
  ComplementFormDialog,
  NO_STAGE,
  formOf,
  priceText,
  toCents,
  unitShort,
  useStageOptions,
  type ComplementForm,
} from './ComplementFormDialog'

// Actions / Hooks
import {
  createComplement,
  getAllComplements,
  getProductComplements,
  saveProductComplements,
  updateComplement,
  type Complement,
} from '@/actions/product-complements'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { FEATURES } from '@/consts/features'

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

const EDIT = COMPLEMENT_EDIT
const VALUES = COMPLEMENT_VALUES

interface Props {
  productId: string
  // O grupo e o setor do produto: o complemento novo nasce neles
  categoryId: string
  sectorId: string
  // O produto é de gráfica (impresso em folha): só nele o preço por tamanho
  // da folha tem uso
  printProduct?: boolean
}

export function ProductComplements({
  productId,
  categoryId,
  sectorId,
  printProduct = false,
}: Props) {
  const queryClient = useQueryClient()
  const { data: linked = [] } = useQuery({
    queryKey: ['product-complements', productId],
    queryFn: () => getProductComplements(productId),
  })
  const { data: all = [] } = useQuery({
    queryKey: ['complements'],
    queryFn: () => getAllComplements(),
  })

  const stageOptions = useStageOptions()

  const [picked, setPicked] = useState<string[]>([])
  const [pickerOpen, setPickerOpen] = useState(false)
  const [form, setForm] = useState<ComplementForm | null>(null)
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
      toast.error(res.message || 'Não foi possível gravar os processos.')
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
        ? 'Processo acrescentado ao produto'
        : 'Processos acrescentados ao produto',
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

  const openEdit = (complement: Complement) => setForm(formOf(complement))

  const saveForm = async () => {
    if (!form) return
    const name = form.name.trim()
    if (!name) {
      toast.error('Dê um nome ao processo.')
      return
    }
    const cents = toCents(form.price)
    if (cents === null) {
      toast.error('Informe o preço de venda do processo.')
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
        toast.error(res.message || 'Não foi possível gravar o processo.')
        return
      }
      toast.success('Processo atualizado')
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
      toast.error(created.message || 'Não foi possível criar o processo.')
      return
    }
    setForm(null)
    // O complemento novo já entra neste produto
    await saveLinks([...linkedIds, id], 'Processo criado e acrescentado')
  }

  return (
    <TooltipProvider>
      <div className="w-full space-y-3">
        <div className="flex items-center gap-1.5">
          <h4 className="type-card-title">Processos</h4>
          <InfoHint title="Processos">
            <p>
              O que pode ser acrescentado a este produto depois de lançado no
              pedido: um acabamento, um serviço a mais, uma despesa cobrada à
              parte.
            </p>
            <p>
              Crie o processo aqui ou acrescente um que já existe. O mesmo
              processo serve a vários produtos, e o preço dele é um só.
            </p>
            <p>
              No pedido, ao concluir o item, o vendedor marca os processos que
              quer.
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
                    {/* Pela composição, as tabelas do cadastro não valem */}
                    {complement.hasTiers && !complement.byComposition
                      ? ' · tabelado por quantidade'
                      : ''}
                    {complement.hasFormatPrices && !complement.byComposition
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
                    {hasPapers &&
                      (printProduct || complement.hasFormatPrices) && (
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
                          'Processo tirado deste produto',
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
                            ? 'Escolha os processos já cadastrados'
                            : picked.length === 1
                              ? '1 processo marcado'
                              : `${picked.length} processos marcados`}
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
                        aria-label="Processos"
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
              Novo processo
            </Button>
          </fieldset>
        </PermissionGate>
      </div>

      <ComplementFormDialog
        form={form}
        setForm={setForm}
        saving={saving}
        onSave={saveForm}
        stageOptions={stageOptions}
      />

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
