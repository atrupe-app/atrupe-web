'use client'

// Os complementos do item no pedido (Maicol, 20/12/2026). É a lógica do
// legado: lançou o item, ao concluir a tela abre para acrescentar o que o
// complementa (um acabamento, um pedágio na instalação). Aparecem só os
// complementos cadastrados no produto daquele item. Cada um entra com a
// medida e a quantidade do item, ou com a quantidade informada aqui, pelo
// preço tabelado dele. O valor soma no item.

import { useEffect, useMemo, useRef, useState } from 'react'

// UI
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

// Components
import { PermissionGate } from '@/components/common/PermissionGate'
import { VariationPicker } from '../../components/QuotationItems/VariationPicker'
import { SelectBasic } from '@/components/common/form/FormSelect'

// Actions
import {
  getProductComplements,
  type Complement,
} from '@/actions/product-complements'
import {
  addItemLine,
  previewItemLine,
  removeItemLine,
  type ItemLineInput,
  type LinePreview,
} from '@/actions/quotation-lines'

// Libs
import { formatCurrencyToBrl } from '@/lib/utils'

// Third-party
import { toast } from 'sonner'
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query'

import type { QuotationItemLineView } from '@/types/sales/quotation'

// Icons
import { IconPlus } from '@tabler/icons-react'

import { QUOTATION_DATA_QUERY_KEY } from './Quotation'

export const UNIT: Record<string, string> = {
  UNITY: 'un',
  AREA: 'm²',
  LENGTH: 'm',
  DURATION: 'h',
  DISTANCE: 'km',
  WEIGHT: 'kg',
  CAPACITY: 'l',
}
const unitOf = (complement: Complement) => UNIT[complement.unitKind] ?? 'un'
// O metro linear que conta o contorno do item (30/12/2026)
const byPerimeter = (complement: Complement) =>
  complement.unitKind === 'LENGTH' && complement.lengthBy === 'PERIMETER'
const measured = (complement: Complement) =>
  complement.unitKind === 'AREA' || complement.unitKind === 'LENGTH'

const toNumber = (text: string) => Number(text.trim().replace(',', '.')) || 0

/** O que o produto oferece: a chave serve também ao botão do item. */
export const useItemComplements = (productId?: string | null) =>
  useQuery({
    enabled: !!productId,
    staleTime: 60_000,
    queryKey: ['product-complements', productId],
    queryFn: () => getProductComplements(productId as string),
  })

interface Props {
  open: boolean
  onClose: () => void
  quotationId: string
  itemId: string
  itemName: string
  productId: string
  // A medida do item, em metros, e a quantidade vendida
  measure: { quantity: number; width: number; height: number }
  // Quantas vezes cada complemento já está no item (pelo nome da linha)
  addedNames: string[]
  // No PRO, as linhas do item: a janela abre com o que já está nele marcado,
  // e desmarcar retira (Maicol, 02/01/2027). Um produto usa vários processos;
  // trocar um por outro é desmarcar e marcar aqui
  lines?: QuotationItemLineView[]
}

export function ItemComplements({
  open,
  onClose,
  quotationId,
  itemId,
  itemName,
  productId,
  measure,
  addedNames,
  lines,
}: Props) {
  const queryClient = useQueryClient()
  const { data: complements = [], isLoading } = useItemComplements(productId)
  const active = useMemo(
    () => complements.filter((complement) => complement.isActive),
    [complements],
  )

  const [picked, setPicked] = useState<string[]>([])
  // A quantidade (ou a largura e a altura) de quem não usa a medida do item
  const [own, setOwn] = useState<{
    [id: string]: { quantity: string; width: string; height: string }
  }>({})
  // O campo do valor por faixa (folhas por apostila), por complemento
  const [extra, setExtra] = useState<{ [id: string]: string }>({})
  // O que o vendedor escolheu nas listas "Escolha de um" do processo (a
  // chapa em que o adesivo é aplicado), por complemento e por linha. Sem
  // escolha, vale a opção padrão do processo (30/12/2026)
  const [choices, setChoices] = useState<{
    [id: string]: { [lineId: string]: string }
  }>({})
  const lastChoiceLists = useRef<{
    [id: string]: NonNullable<LinePreview['choices']>
  }>({})
  const [saving, setSaving] = useState(false)
  const manage = !!lines
  const linesOf = (id: string) =>
    (lines ?? []).filter(
      (line) => line.kind === 'PART' && line.productId === id,
    )
  const present = (id: string) => linesOf(id).length > 0

  useEffect(() => {
    if (open) {
      setPicked(
        complements
          .filter((complement) => complement.isActive && present(complement.id))
          .map((complement) => complement.id),
      )
      setOwn({})
      setExtra({})
      setChoices({})
      lastChoiceLists.current = {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, itemId, isLoading])

  const ownOf = (id: string) =>
    own[id] ?? { quantity: '1', width: '', height: '' }

  const lineOf = (complement: Complement): ItemLineInput | null => {
    const line = baseLineOf(complement)
    const chosenOptions = Object.entries(choices[complement.id] ?? {}).map(
      ([lineId, optionId]) => ({ lineId, optionId }),
    )
    return line && chosenOptions.length
      ? { ...line, choices: chosenOptions }
      : line
  }

  const baseLineOf = (
    complement: Complement,
  ): Extract<ItemLineInput, { kind: 'PART' }> | null => {
    const values = ownOf(complement.id)
    if (measured(complement)) {
      if (complement.followsItem) {
        return { kind: 'PART', productId: complement.id, followsBase: true }
      }
      const width = toNumber(values.width)
      const height =
        complement.unitKind === 'LENGTH' ? 1 : toNumber(values.height)
      const quantity = toNumber(values.quantity) || 1
      if (!(width > 0) || !(height > 0)) return null
      return {
        kind: 'PART',
        productId: complement.id,
        followsBase: false,
        measure: { quantity, width, height },
      }
    }
    // Valor por faixa: o campo (folhas por apostila) e a quantidade
    // (apostilas), os dois informados aqui
    if (complement.closedField) {
      const quantity = toNumber(values.quantity)
      const value = toNumber(extra[complement.id] ?? '')
      if (!(quantity > 0) || !(value > 0)) return null
      return {
        kind: 'PART',
        productId: complement.id,
        measure: { quantity, width: 0, height: 0 },
        extra: value,
      }
    }
    const quantity = complement.followsItem
      ? measure.quantity
      : toNumber(values.quantity)
    if (!(quantity > 0)) return null
    return {
      kind: 'PART',
      productId: complement.id,
      followsBase: complement.followsItem || undefined,
      measure: { quantity, width: 0, height: 0 },
    }
  }

  // O preço de cada complemento marcado, pelo servidor
  // O que entra agora: o marcado que ainda não está no item. O que já está
  // nele se altera pelo lápis da linha
  const chosen = active.filter(
    (complement) => picked.includes(complement.id) && !present(complement.id),
  )
  // O que estava no item e foi desmarcado: sai
  const removed = active.filter(
    (complement) => present(complement.id) && !picked.includes(complement.id),
  )
  const previews = useQueries({
    queries: chosen.map((complement) => {
      const line = lineOf(complement)
      return {
        enabled: open && !!line,
        queryKey: ['line-preview', quotationId, itemId, line],
        queryFn: () =>
          previewItemLine({ quotationId, itemId, line: line as ItemLineInput }),
      }
    }),
  })
  const priceOf = (id: string) => {
    const index = chosen.findIndex((complement) => complement.id === id)
    const res = index >= 0 ? previews[index]?.data : undefined
    return res?.success ? (res.data?.price ?? null) : null
  }
  const errorOf = (id: string) => {
    const index = chosen.findIndex((complement) => complement.id === id)
    const res = index >= 0 ? previews[index]?.data : undefined
    return res && !res.success ? res.message : null
  }
  // As listas "Escolha de um" do processo, que a conta do servidor devolve.
  // A última lista de cada processo fica guardada: enquanto a conta é
  // refeita com a escolha nova, as caixas continuam na tela
  const choiceListsOf = (id: string) => {
    const index = chosen.findIndex((complement) => complement.id === id)
    const res = index >= 0 ? previews[index]?.data : undefined
    if (res?.success) lastChoiceLists.current[id] = res.data?.choices ?? []
    return lastChoiceLists.current[id] ?? []
  }
  // A marca e a cor do material: sem elas o processo não entra
  const missingVariation = (id: string) =>
    choiceListsOf(id).some(
      (list) =>
        list.required && list.options.length > 1 && !choices[id]?.[list.lineId],
    )
  const setChoice = (id: string, lineId: string, optionId: string) =>
    setChoices((current) => {
      const { [lineId]: _old, ...rest } = current[id] ?? {}
      return {
        ...current,
        [id]: optionId ? { ...rest, [lineId]: optionId } : rest,
      }
    })
  const total = chosen.reduce(
    (sum, complement) => sum + (priceOf(complement.id) ?? 0),
    0,
  )
  const ready =
    chosen.length + removed.length > 0 &&
    chosen.every((complement) => !!lineOf(complement)) &&
    !chosen.some((complement) => missingVariation(complement.id)) &&
    !chosen.some((complement) => errorOf(complement.id))

  const add = async () => {
    setSaving(true)
    const names: string[] = []
    for (const complement of chosen) {
      const line = lineOf(complement)
      if (!line) continue
      const res = await addItemLine({ quotationId, itemId, line })
      if (!res.success) {
        toast.error(`${complement.name}: ${res.message}`)
        break
      }
      names.push(complement.name)
    }
    // Só retira depois de tudo o que foi marcado ter entrado
    let taken = 0
    if (names.length === chosen.length) {
      const leaving = removed.flatMap((complement) =>
        linesOf(complement.id).map((line) => ({ complement, line })),
      )
      for (const { complement, line } of leaving) {
        const res = await removeItemLine({
          quotationId,
          itemId,
          lineId: line.id,
        })
        if (!res.success) {
          toast.error(`${complement.name}: ${res.message}`)
          break
        }
        taken += 1
      }
    }
    setSaving(false)
    queryClient.invalidateQueries({ queryKey: [QUOTATION_DATA_QUERY_KEY] })
    if (!names.length && !taken) return
    if (names.length) {
      toast.success(
        names.length === 1
          ? `${names[0]} acrescentado a ${itemName}`
          : `${names.length} processos acrescentados a ${itemName}`,
      )
    }
    if (taken) {
      toast.success(
        removed.length === 1
          ? `${removed[0].name} retirado de ${itemName}`
          : `${removed.length} processos retirados de ${itemName}`,
      )
    }
    onClose()
  }

  // O produto sem complemento não abre a tela
  useEffect(() => {
    if (open && !isLoading && active.length === 0) onClose()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isLoading, active.length])

  const setOwnField = (
    id: string,
    field: 'quantity' | 'width' | 'height',
    value: string,
  ) =>
    setOwn((current) => ({
      ...current,
      [id]: { ...ownOf(id), [field]: value },
    }))

  return (
    <Dialog
      open={open && (isLoading || active.length > 0)}
      onOpenChange={(next) => !next && onClose()}
    >
      <DialogContent className="sm:max-w-[680px]">
        <DialogHeader>
          <DialogTitle>Processos</DialogTitle>
          <DialogDescription>
            {manage
              ? `Marque os processos de ${itemName}. Desmarcar retira do item.`
              : `Marque o que acrescentar a ${itemName}. O valor soma no item.`}
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-2">
          {isLoading ? (
            <Skeleton className="h-24 w-full" />
          ) : (
            active.map((complement) => {
              const on = picked.includes(complement.id)
              const count = addedNames.filter(
                (name) => name === complement.name,
              ).length
              const price = priceOf(complement.id)
              const error = errorOf(complement.id)
              const values = ownOf(complement.id)
              // O que já está no item não é refeito aqui
              const here = on && present(complement.id)
              const herePrice = linesOf(complement.id).reduce(
                (sum, line) => sum + (line.price ?? 0),
                0,
              )
              const choiceLists =
                on && !here ? choiceListsOf(complement.id) : []
              return (
                <div
                  key={complement.id}
                  className={
                    on
                      ? 'rounded-lg border border-brand-300 bg-brand-50 px-4 py-3'
                      : 'rounded-lg border border-gray-200 px-4 py-3'
                  }
                >
                  <label className="flex cursor-pointer items-center gap-3">
                    <Checkbox
                      checked={on}
                      onCheckedChange={(next) =>
                        setPicked((current) =>
                          next
                            ? [...current, complement.id]
                            : current.filter((id) => id !== complement.id),
                        )
                      }
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-gray-900">
                        {complement.name}
                      </span>
                      <span className="block text-xs text-gray">
                        {complement.closedField
                          ? `Valor por faixa de ${complement.closedField.name.toLowerCase()}`
                          : complement.followsItem
                            ? measured(complement)
                              ? byPerimeter(complement)
                                ? 'No perímetro do item'
                                : 'Na medida do item'
                              : `Na quantidade do item: ${String(measure.quantity).replace('.', ',')} ${unitOf(complement)}`
                            : 'Quantidade informada aqui'}
                        {count > 0
                          ? count === 1
                            ? ' · já acrescentado uma vez'
                            : ` · já acrescentado ${count} vezes`
                          : ''}
                      </span>
                    </span>
                    <PermissionGate permissions={['values:values:view']}>
                      <span className="text-sm font-medium text-gray-800">
                        {/* Antes de marcar: o preço tabelado, ou "Pela
                            composição" no processo que cobra por ela (o
                            tabelado dele não é o que será cobrado) */}
                        {here
                          ? formatCurrencyToBrl(herePrice)
                          : on && price !== null
                            ? formatCurrencyToBrl(price)
                            : complement.closedField
                              ? ''
                              : complement.byComposition
                                ? 'Pela composição'
                                : complement.unitPrice === null
                                  ? ''
                                  : `${formatCurrencyToBrl(complement.unitPrice)} por ${unitOf(complement)}${byPerimeter(complement) ? ' de perímetro' : ''}`}
                      </span>
                    </PermissionGate>
                  </label>
                  {on &&
                    !here &&
                    (complement.closedField || !complement.followsItem) && (
                      <div className="mt-3 flex flex-wrap items-end gap-3 pl-7">
                        {complement.closedField && (
                          <div className="flex w-[190px] flex-col gap-1.5">
                            <label
                              htmlFor={`complement-extra-${complement.id}`}
                              className="text-sm font-medium text-gray-700"
                            >
                              {complement.closedField.name}
                            </label>
                            <Input
                              id={`complement-extra-${complement.id}`}
                              inputMode="numeric"
                              placeholder={
                                complement.closedField.limit
                                  ? `Até ${complement.closedField.limit}`
                                  : undefined
                              }
                              value={extra[complement.id] ?? ''}
                              onChange={(event) =>
                                setExtra((current) => ({
                                  ...current,
                                  [complement.id]: event.target.value.replace(
                                    /\D/g,
                                    '',
                                  ),
                                }))
                              }
                            />
                          </div>
                        )}
                        <div className="flex w-[120px] flex-col gap-1.5">
                          <label
                            htmlFor={`complement-qty-${complement.id}`}
                            className="text-sm font-medium text-gray-700"
                          >
                            {measured(complement)
                              ? 'Quantidade'
                              : `Quantidade (${unitOf(complement)})`}
                          </label>
                          <Input
                            id={`complement-qty-${complement.id}`}
                            inputMode="decimal"
                            value={values.quantity}
                            onChange={(event) =>
                              setOwnField(
                                complement.id,
                                'quantity',
                                event.target.value,
                              )
                            }
                          />
                        </div>
                        {measured(complement) && (
                          <div className="flex w-[130px] flex-col gap-1.5">
                            <label
                              htmlFor={`complement-w-${complement.id}`}
                              className="text-sm font-medium text-gray-700"
                            >
                              {complement.unitKind === 'LENGTH'
                                ? 'Comprimento (m)'
                                : 'Largura (m)'}
                            </label>
                            <Input
                              id={`complement-w-${complement.id}`}
                              inputMode="decimal"
                              value={values.width}
                              onChange={(event) =>
                                setOwnField(
                                  complement.id,
                                  'width',
                                  event.target.value,
                                )
                              }
                            />
                          </div>
                        )}
                        {complement.unitKind === 'AREA' && (
                          <div className="flex w-[130px] flex-col gap-1.5">
                            <label
                              htmlFor={`complement-h-${complement.id}`}
                              className="text-sm font-medium text-gray-700"
                            >
                              Altura (m)
                            </label>
                            <Input
                              id={`complement-h-${complement.id}`}
                              inputMode="decimal"
                              value={values.height}
                              onChange={(event) =>
                                setOwnField(
                                  complement.id,
                                  'height',
                                  event.target.value,
                                )
                              }
                            />
                          </div>
                        )}
                      </div>
                    )}
                  {/* As listas "Escolha de um" do processo: o vendedor vê
                      as opções (a chapa) e escolhe; o valor acompanha */}
                  {on && choiceLists.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-end gap-3 pl-7">
                      {choiceLists.map((list) =>
                        list.required ? (
                          <VariationPicker
                            key={list.lineId}
                            name={`complement-choice-${complement.id}-${list.lineId}`}
                            prefix={list.name}
                            className="w-[200px]"
                            options={list.options}
                            value={choices[complement.id]?.[list.lineId] ?? ''}
                            onChange={(id) =>
                              setChoice(complement.id, list.lineId, id)
                            }
                          />
                        ) : (
                          <SelectBasic
                            key={list.lineId}
                            name={`complement-choice-${complement.id}-${list.lineId}`}
                            label={list.name}
                            className="w-[260px]"
                            options={list.options.map((option) => ({
                              value: option.id,
                              label: option.name,
                            }))}
                            value={
                              choices[complement.id]?.[list.lineId] ??
                              list.selectedId
                            }
                            onChange={(value) =>
                              value &&
                              setChoice(
                                complement.id,
                                list.lineId,
                                String(value),
                              )
                            }
                          />
                        ),
                      )}
                    </div>
                  )}
                  {on && error && (
                    <p className="mt-2 pl-7 text-sm text-error-700">{error}</p>
                  )}
                </div>
              )
            })
          )}
        </DialogBody>
        <DialogFooter className="items-center sm:justify-between">
          <PermissionGate
            permissions={['values:values:view']}
            fallback={<span />}
          >
            <p className="text-sm text-gray-700">
              {chosen.length > 0
                ? manage
                  ? `A acrescentar: ${formatCurrencyToBrl(total)}`
                  : `Processos marcados: ${formatCurrencyToBrl(total)}`
                : ''}
            </p>
          </PermissionGate>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              {chosen.length || (manage && picked.length + removed.length)
                ? 'Cancelar'
                : 'Agora não'}
            </Button>
            <Button
              type="button"
              LeftIcon={manage ? undefined : IconPlus}
              disabled={!ready}
              isLoading={saving}
              onClick={add}
            >
              {manage ? 'Salvar' : 'Acrescentar ao item'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

const toText = (value: number) => String(value).replace('.', ',')

/**
 * A quantidade (ou a medida) de um complemento já lançado no item. Só o
 * complemento de quantidade informada: o que acompanha o item muda com ele.
 * O novo entra antes de o antigo sair: se o novo for recusado, nada muda.
 */
export function ComplementLineEdit({
  line,
  onClose,
  quotationId,
  itemId,
  productId,
}: {
  line: QuotationItemLineView | null
  onClose: () => void
  quotationId: string
  itemId: string
  productId: string
}) {
  const queryClient = useQueryClient()
  const { data: complements = [] } = useItemComplements(productId)
  const complement = complements.find((row) => row.id === line?.productId)
  const [values, setValues] = useState({ quantity: '1', width: '', height: '' })
  const [extraValue, setExtraValue] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!line) return
    setExtraValue(line.fields?.[0] ? String(line.fields[0].value) : '')
    setValues({
      quantity: toText(line.measure?.quantity ?? 1),
      width: line.measure?.width ? toText(line.measure.width / 1000) : '',
      height: line.measure?.height ? toText(line.measure.height / 1000) : '',
    })
  }, [line])

  const area = complement?.unitKind === 'AREA'
  const length = complement?.unitKind === 'LENGTH'
  const quantity = toNumber(values.quantity)
  const width = area || length ? toNumber(values.width) : 0
  const height = area ? toNumber(values.height) : length ? 1 : 0
  const closedField = complement?.closedField ?? null
  const valid =
    !!complement &&
    quantity > 0 &&
    (!(area || length) || (width > 0 && height > 0)) &&
    (!closedField || toNumber(extraValue) > 0)

  const save = async () => {
    if (!line || !complement || !valid) return
    setSaving(true)
    const added = await addItemLine({
      quotationId,
      itemId,
      line: {
        kind: 'PART',
        productId: complement.id,
        followsBase: area || length ? false : undefined,
        measure: { quantity, width, height },
        ...(closedField ? { extra: toNumber(extraValue) } : {}),
        // A escolha feita nas listas do processo continua na linha nova
        replaces: line.id,
      },
    })
    if (!added.success) {
      setSaving(false)
      toast.error(added.message)
      return
    }
    const removed = await removeItemLine({
      quotationId,
      itemId,
      lineId: line.id,
    })
    setSaving(false)
    queryClient.invalidateQueries({ queryKey: [QUOTATION_DATA_QUERY_KEY] })
    if (!removed.success) {
      toast.error(
        `${line.name} ficou duas vezes no item. Retire a linha antiga.`,
      )
    } else {
      toast.success(`${line.name} atualizado`)
    }
    onClose()
  }

  const field = (key: 'quantity' | 'width' | 'height', label: string) => (
    <div className="flex w-[140px] flex-col gap-1.5">
      <label
        htmlFor={`complement-edit-${key}`}
        className="text-sm font-medium text-gray-700"
      >
        {label}
      </label>
      <Input
        id={`complement-edit-${key}`}
        inputMode="decimal"
        value={values[key]}
        onChange={(event) =>
          setValues((current) => ({ ...current, [key]: event.target.value }))
        }
      />
    </div>
  )

  return (
    <Dialog open={!!line} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>{line?.name ?? 'Processo'}</DialogTitle>
          <DialogDescription>
            Altere a quantidade deste processo. O valor do item é refeito.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <div className="flex flex-wrap items-end gap-3">
            {closedField && (
              <div className="flex w-[190px] flex-col gap-1.5">
                <label
                  htmlFor="complement-edit-extra"
                  className="text-sm font-medium text-gray-700"
                >
                  {closedField.name}
                </label>
                <Input
                  id="complement-edit-extra"
                  inputMode="numeric"
                  placeholder={
                    closedField.limit ? `Até ${closedField.limit}` : undefined
                  }
                  value={extraValue}
                  onChange={(event) =>
                    setExtraValue(event.target.value.replace(/\D/g, ''))
                  }
                />
              </div>
            )}
            {field(
              'quantity',
              area || length || !complement
                ? 'Quantidade'
                : `Quantidade (${unitOf(complement)})`,
            )}
            {(area || length) &&
              field('width', length ? 'Comprimento (m)' : 'Largura (m)')}
            {area && field('height', 'Altura (m)')}
          </div>
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={!valid}
            isLoading={saving}
            onClick={save}
          >
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
