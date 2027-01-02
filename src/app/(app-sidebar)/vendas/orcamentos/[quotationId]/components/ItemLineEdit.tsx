'use client'

// Editar um processo (ou produto) já lançado dentro do item (Maicol,
// 02/01/2027). Antes só dava para mudar a quantidade do que não acompanhava
// o item; o material escolhido não se trocava, e era preciso retirar e
// lançar de novo. Aqui se altera o mesmo que se informa ao acrescentar: a
// medida, a quantidade e as listas do processo. A linha é refeita no lugar
// dela, e o preço vem da prévia do servidor.

import { useEffect, useState } from 'react'

// UI
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
import { SelectBasic } from '@/components/common/form/FormSelect'
import { VariationPicker } from '../../components/QuotationItems/VariationPicker'

// Actions
import {
  previewItemLine,
  updateItemLine,
  type ItemLineInput,
  type LinePreview,
} from '@/actions/quotation-lines'

// Libs
import { formatCurrencyToBrl } from '@/lib/utils'

// Third-party
import { toast } from 'sonner'
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import type { QuotationItemLineView } from '@/types/sales/quotation'

import { UNIT as COMPLEMENT_UNIT, useItemComplements } from './ItemComplements'
import { QUOTATION_DATA_QUERY_KEY } from './Quotation'

const toText = (value: number) => String(value).replace('.', ',')
const toNumber = (text: string) => Number(text.trim().replace(',', '.')) || 0

interface Props {
  line: QuotationItemLineView
  onClose: () => void
  quotationId: string
  itemId: string
  // O produto do item, para saber como o processo foi oferecido nele
  productId?: string | null
}

export function ItemLineEdit({
  line,
  onClose,
  quotationId,
  itemId,
  productId,
}: Props) {
  const queryClient = useQueryClient()
  const { data: complements = [] } = useItemComplements(productId)
  const complement = complements.find((row) => row.id === line.productId)
  const closedField = complement?.closedField ?? null

  // O que vem do item (a medida, a quantidade) não se altera aqui: muda com
  // ele. Altera-se o que foi informado no processo (Maicol, 02/01/2027)
  const follows = line.followsBase === true
  const [values, setValues] = useState({
    quantity: toText(line.measure?.quantity ?? 1),
    width: line.measure?.width ? toText(line.measure.width / 1000) : '',
    height: line.measure?.height ? toText(line.measure.height / 1000) : '',
  })
  const [extra, setExtra] = useState(
    line.kind === 'PART' && line.fields?.[0]
      ? String(line.fields[0].value)
      : '',
  )
  // Só o que foi trocado agora: o resto continua o da linha
  const [changed, setChanged] = useState<{ [lineId: string]: string }>({})
  const [saving, setSaving] = useState(false)

  // A unidade de venda da linha: a prévia do servidor diz; até ela chegar,
  // o cadastro do processo ou a medida que a linha guarda
  const [unitKind, setUnitKind] = useState<string | null>(
    line.kind === 'PROCESS' ? 'AREA' : null,
  )
  const kind =
    unitKind ??
    complement?.unitKind ??
    (line.measure?.width ? (line.measure.height ? 'AREA' : 'LENGTH') : 'UNITY')
  const area = kind === 'AREA'
  const length = kind === 'LENGTH'
  // Por metro a altura não se informa: vale 1 m, como ao lançar
  const measure = {
    quantity: toNumber(values.quantity),
    width: area || length ? toNumber(values.width) : 0,
    height: area ? toNumber(values.height) : length ? 1 : 0,
  }
  // A marca trocada, com a cor ainda por escolher, fica em branco e não vai
  const choices = Object.entries(changed)
    .filter(([, optionId]) => optionId)
    .map(([lineId, optionId]) => ({ lineId, optionId }))

  const input: ItemLineInput =
    line.kind === 'PROCESS'
      ? {
          kind: 'PROCESS',
          processId: String(line.processId),
          followsBase: follows,
          measure: follows ? undefined : measure,
          fields: line.fields ?? undefined,
          ...(choices.length ? { choices } : {}),
          replaces: line.id,
        }
      : {
          kind: 'PART',
          productId: String(line.productId),
          // O vendido por unidade sem acompanhar o item não leva a marca
          followsBase:
            follows || (line.followsBase === null ? undefined : false),
          measure: follows ? undefined : measure,
          ...(extra ? { extra: toNumber(extra) } : {}),
          ...(choices.length ? { choices } : {}),
          replaces: line.id,
        }

  const { data: previewRes, isFetching } = useQuery({
    queryKey: ['line-preview', quotationId, itemId, input],
    queryFn: () => previewItemLine({ quotationId, itemId, line: input }),
    placeholderData: keepPreviousData,
  })
  const preview = previewRes?.success ? previewRes.data : null
  const previewError =
    previewRes && !previewRes.success ? previewRes.message : null

  // As listas ficam na tela enquanto a conta é refeita ou falta uma medida
  const [lists, setLists] = useState<NonNullable<LinePreview['choices']>>([])
  useEffect(() => {
    if (!preview) return
    setLists(preview.choices ?? [])
    if (preview.detail) setUnitKind(preview.detail.unitKind)
  }, [preview])

  const valid =
    follows ||
    (measure.quantity > 0 &&
      (!(area || length) || measure.width > 0) &&
      (!area || measure.height > 0) &&
      (!closedField || toNumber(extra) > 0))

  const save = async () => {
    setSaving(true)
    const res = await updateItemLine({
      quotationId,
      itemId,
      lineId: line.id,
      line: input,
    })
    setSaving(false)
    if (!res.success) {
      toast.error(res.message)
      return
    }
    queryClient.invalidateQueries({ queryKey: [QUOTATION_DATA_QUERY_KEY] })
    toast.success(`${line.name} atualizado`)
    onClose()
  }

  const field = (key: 'quantity' | 'width' | 'height', label: string) => (
    <div className="flex min-w-[120px] flex-1 flex-col gap-1.5">
      <label
        htmlFor={`line-edit-${key}`}
        className="text-sm font-medium text-gray-700"
      >
        {label}
      </label>
      <Input
        id={`line-edit-${key}`}
        inputMode="decimal"
        value={values[key]}
        onChange={(event) =>
          setValues((current) => ({ ...current, [key]: event.target.value }))
        }
      />
    </div>
  )

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{line.name}</DialogTitle>
          <DialogDescription>
            {follows
              ? 'Troque o material. A quantidade e a medida são as do item.'
              : 'Troque o material, a quantidade ou a medida. O valor do item é refeito.'}
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-4">
          {lists.length > 0 && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {lists.map((list) => {
                const value = changed[list.lineId] ?? list.selectedId
                const change = (id: string) =>
                  setChanged((current) => ({ ...current, [list.lineId]: id }))
                return list.required ? (
                  <VariationPicker
                    key={list.lineId}
                    name={`line-edit-choice-${list.lineId}`}
                    prefix={list.name}
                    options={list.options}
                    value={value}
                    onChange={change}
                  />
                ) : (
                  <SelectBasic
                    key={list.lineId}
                    name={`line-edit-choice-${list.lineId}`}
                    label={list.name}
                    options={list.options.map((option) => ({
                      value: option.id,
                      label: option.name,
                    }))}
                    value={value}
                    onChange={(next) => next && change(String(next))}
                  />
                )
              })}
            </div>
          )}
          {!follows && (
            <div className="flex flex-wrap items-end gap-3">
              {closedField && (
                <div className="flex min-w-[160px] flex-1 flex-col gap-1.5">
                  <label
                    htmlFor="line-edit-extra"
                    className="text-sm font-medium text-gray-700"
                  >
                    {closedField.name}
                  </label>
                  <Input
                    id="line-edit-extra"
                    inputMode="numeric"
                    placeholder={
                      closedField.limit ? `Até ${closedField.limit}` : undefined
                    }
                    value={extra}
                    onChange={(event) =>
                      setExtra(event.target.value.replace(/\D/g, ''))
                    }
                  />
                </div>
              )}
              {field(
                'quantity',
                area || length
                  ? 'Quantidade'
                  : `Quantidade (${COMPLEMENT_UNIT[kind] ?? 'un'})`,
              )}
              {(area || length) &&
                field('width', length ? 'Comprimento (m)' : 'Largura (m)')}
              {area && field('height', 'Altura (m)')}
            </div>
          )}
          {follows && preview && lists.length === 0 && (
            <p className="text-sm text-gray">
              Nada a alterar aqui: a quantidade e a medida são as do item.
            </p>
          )}
          {valid && previewError && (
            <p className="text-sm text-error-700">{previewError}</p>
          )}
        </DialogBody>
        <DialogFooter className="items-center sm:justify-between">
          <PermissionGate
            permissions={['values:values:view']}
            fallback={<span />}
          >
            <p className="text-sm text-gray-700">
              Preço de venda:{' '}
              <span className="font-semibold text-gray-900">
                {valid && preview?.price !== undefined
                  ? formatCurrencyToBrl(preview.price)
                  : '—'}
              </span>
            </p>
          </PermissionGate>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={
                !valid ||
                !preview ||
                isFetching ||
                lists.some(
                  (list) => list.required && changed[list.lineId] === '',
                )
              }
              isLoading={saving}
              onClick={save}
            >
              Salvar
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
