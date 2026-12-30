'use client'

// O campo do orçamento criado a partir do tipo de cálculo (Maicol,
// 30/12/2026): ao escolher um cálculo que lê um valor informado na venda
// ("Perímetro ÷ campo novo"), esta janela pede o nome do campo, com os mais
// comuns prontos para clicar, e cria o campo ali mesmo.

import { useEffect, useState } from 'react'

// UI
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

// Consts
import { FIELD_SUGGESTIONS } from '@/consts/processes'

export type NewFieldValues = {
  name: string
  defaultValue: number
  allowsFraction: boolean
}

const empty = { name: '', value: '', allowsFraction: false }

const toNumber = (text: string) => Number(text.trim().replace(',', '.'))

export function NewFieldPrompt({
  open,
  takenNames,
  onOpenChange,
  onSave,
}: {
  open: boolean
  // Os campos que o processo ou o produto já tem: não se repetem
  takenNames: string[]
  onOpenChange: (open: boolean) => void
  onSave: (values: NewFieldValues) => Promise<boolean>
}) {
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) setForm(empty)
  }, [open])

  const taken = takenNames.map((name) => name.trim().toLowerCase())
  const suggestions = FIELD_SUGGESTIONS.filter(
    (item) => !taken.includes(item.name.toLowerCase()),
  )
  const name = form.name.trim()
  const value = form.value.trim() === '' ? 0 : toNumber(form.value)
  const repeated = taken.includes(name.toLowerCase())
  const valid = !!name && !repeated && Number.isFinite(value) && value >= 0

  const save = async () => {
    if (!valid) return
    setSaving(true)
    const ok = await onSave({
      name,
      defaultValue: value,
      allowsFraction: form.allowsFraction,
    })
    setSaving(false)
    if (ok) onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Campo do orçamento</DialogTitle>
          <DialogDescription>
            O valor que o vendedor informa na venda e que este cálculo usa.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-4">
          {suggestions.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {suggestions.map((item) => (
                <Button
                  key={item.name}
                  type="button"
                  size="sm"
                  variant="neutralOutline"
                  onClick={() =>
                    setForm({
                      name: item.name,
                      value: String(item.defaultValue).replace('.', ','),
                      allowsFraction: item.allowsFraction,
                    })
                  }
                >
                  {item.name}
                </Button>
              ))}
            </div>
          )}
          <div className="flex flex-col">
            <Label htmlFor="new-field-name" className="mb-2" requiredMark>
              Nome do campo
            </Label>
            <Input
              id="new-field-name"
              autoComplete="off"
              placeholder="Ex.: Número de letras"
              value={form.name}
              onChange={(event) =>
                setForm({ ...form, name: event.target.value })
              }
            />
            {repeated && (
              <p className="mt-1 text-sm text-error-700">
                Já existe um campo com esse nome. Escolha-o na lista de tipos de
                cálculo.
              </p>
            )}
          </div>
          <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2">
            <div className="flex flex-col">
              <Label htmlFor="new-field-value" className="mb-2">
                Valor padrão
              </Label>
              <Input
                id="new-field-value"
                inputMode="decimal"
                placeholder="0"
                value={form.value}
                onChange={(event) =>
                  setForm({ ...form, value: event.target.value })
                }
              />
            </div>
            <div className="flex h-[var(--campo-h)] items-center gap-2">
              <Switch
                checked={form.allowsFraction}
                onCheckedChange={(on) =>
                  setForm({ ...form, allowsFraction: on })
                }
                aria-label="Aceita fração"
              />
              <span className="text-sm">Aceita fração</span>
            </div>
          </div>
        </DialogBody>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={!valid}
            isLoading={saving}
            onClick={save}
          >
            Criar campo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
