'use client'

// Valor fechado por faixa do complemento (Maicol, 23/12/2026), só no PRO. A
// encadernação tem um valor por apostila conforme o número de folhas dela:
// o vendedor informa as folhas por apostila e o número de apostilas. Aqui a
// empresa diz o nome do campo, o limite e o valor de cada faixa.

import { useEffect, useState } from 'react'

// UI
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogBody,
  DialogTitle,
  DialogFooter,
  DialogHeader,
  DialogContent,
  DialogDescription,
} from '@/components/ui/dialog'

// Components
import { BrlInput } from '@/components/common/BrlInput'
import { ActionButton } from '@/components/common/ActionButton'

// Actions
import { saveClosedPrice, type ClosedPrice } from '@/actions/processes'

// Third-party
import { toast } from 'sonner'

// Icons
import { IconPlus, IconTrash } from '@tabler/icons-react'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  processId: string
  processName: string
  current: ClosedPrice | null
  onSaved: () => void
}

type Row = { from: string; price: number }

const rowsOf = (current: ClosedPrice | null): Row[] =>
  current?.tiers.length
    ? current.tiers.map((tier) => ({
        from: String(tier.from),
        price: tier.price,
      }))
    : [{ from: '1', price: 0 }]

export function ClosedPriceDialog({
  open,
  onOpenChange,
  processId,
  processName,
  current,
  onSaved,
}: Props) {
  const [fieldName, setFieldName] = useState('')
  const [limit, setLimit] = useState('')
  const [rows, setRows] = useState<Row[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setFieldName(current?.fieldName ?? '')
    setLimit(current?.limit ? String(current.limit) : '')
    setRows(rowsOf(current))
  }, [open, current])

  const setRow = (index: number, values: Partial<Row>) =>
    setRows((list) =>
      list.map((row, position) =>
        position === index ? { ...row, ...values } : row,
      ),
    )

  const save = async (tiers: ClosedPrice['tiers']) => {
    setSaving(true)
    const res = await saveClosedPrice({
      processId,
      values: {
        fieldName: fieldName.trim(),
        limit: Number(limit) > 0 ? Math.round(Number(limit)) : null,
        tiers,
      },
    })
    setSaving(false)
    if (!res.success) return toast.error(res.message)
    toast.success(
      tiers.length
        ? 'Valor por faixa gravado'
        : 'O complemento voltou ao preço de antes',
    )
    onSaved()
    onOpenChange(false)
  }

  const submit = () => {
    const tiers = rows.map((row) => ({
      from: Math.round(Number(row.from)),
      price: row.price,
    }))
    if (!fieldName.trim()) {
      return toast.error('Informe o nome do campo que o vendedor preenche.')
    }
    if (tiers.some((tier) => !(tier.from >= 1))) {
      return toast.error('Toda faixa começa num número a partir de 1.')
    }
    return save(tiers)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>Valor por faixa de {processName}</DialogTitle>
          <DialogDescription>
            O vendedor informa o campo abaixo e a quantidade. O valor da faixa é
            cobrado por unidade.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_160px]">
            <div className="space-y-1.5">
              <label htmlFor="closed-field" className="text-sm font-medium">
                Campo que o vendedor preenche
              </label>
              <Input
                id="closed-field"
                value={fieldName}
                maxLength={60}
                placeholder="Folhas por apostila"
                onChange={(event) => setFieldName(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="closed-limit" className="text-sm font-medium">
                Limite do campo
              </label>
              <Input
                id="closed-limit"
                inputMode="numeric"
                value={limit}
                placeholder="Sem limite"
                onChange={(event) =>
                  setLimit(event.target.value.replace(/\D/g, ''))
                }
              />
            </div>
          </div>
          <div className="space-y-2">
            <div className="grid grid-cols-[140px_1fr_40px] gap-3 text-sm font-medium text-gray-700">
              <span>A partir de</span>
              <span>Valor por unidade</span>
              <span />
            </div>
            {rows.map((row, index) => (
              <div
                key={index}
                className="grid grid-cols-[140px_1fr_40px] items-center gap-3"
              >
                <Input
                  aria-label={`Faixa ${index + 1}: a partir de`}
                  inputMode="numeric"
                  value={row.from}
                  onChange={(event) =>
                    setRow(index, {
                      from: event.target.value.replace(/\D/g, ''),
                    })
                  }
                />
                <BrlInput
                  aria-label={`Faixa ${index + 1}: valor por unidade`}
                  value={row.price}
                  onChange={(price) => setRow(index, { price })}
                />
                <ActionButton
                  Icon={IconTrash}
                  tooltip="Tirar a faixa"
                  disabled={rows.length === 1}
                  onClick={() =>
                    setRows((list) =>
                      list.filter((_, position) => position !== index),
                    )
                  }
                />
              </div>
            ))}
            <Button
              size="sm"
              type="button"
              variant="outline"
              LeftIcon={IconPlus}
              onClick={() =>
                setRows((list) => [...list, { from: '', price: 0 }])
              }
            >
              Acrescentar faixa
            </Button>
          </div>
        </DialogBody>
        <DialogFooter className="sm:justify-between">
          {current ? (
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => save([])}
            >
              Tirar a tabela
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button
              type="button"
              variant="neutralOutline"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="button" isLoading={saving} onClick={submit}>
              Salvar
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
