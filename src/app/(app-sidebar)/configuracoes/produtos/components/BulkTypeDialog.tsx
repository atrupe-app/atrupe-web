'use client'

// O tipo de vários produtos de uma vez (Maicol, 27/11/2026): quem sobe para o
// LITE marca os produtos de gráfica sem abrir um por um. Só Padrão e Gráfica:
// o terceirizado pede fornecedor e custo, produto a produto, e fica como está.

import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { createItemNew } from '@/actions/_cruds'
import { usePlanErrorToast } from '@/hooks/usePlanErrorToast'
import { cn } from '@/lib/utils'

type Structure = 'STANDARD' | 'SHEET'

const OPTIONS: { value: Structure; label: string; description: string }[] = [
  {
    value: 'SHEET',
    label: 'Gráfica',
    description:
      'Impresso em folha: o produto ganha papel, sangria, folhas de acerto e a contagem de folhas.',
  },
  {
    value: 'STANDARD',
    label: 'Padrão',
    description: 'O produto comum da comunicação visual, sem papel.',
  },
]

export function BulkTypeDialog({
  open,
  productIds,
  onOpenChange,
  onApplied,
}: {
  open: boolean
  productIds: string[]
  onOpenChange: (open: boolean) => void
  onApplied?: () => void
}) {
  const queryClient = useQueryClient()
  const { notifyActionError } = usePlanErrorToast()
  const [structure, setStructure] = useState<Structure>('SHEET')
  const [saving, setSaving] = useState(false)

  const apply = async () => {
    setSaving(true)
    const res = await createItemNew({
      route: '/product/bulk-structure',
      data: { productIds, structure },
    })
    setSaving(false)
    if (!res.success) {
      notifyActionError(res)
      return
    }
    queryClient.invalidateQueries()
    toast.success(`Tipo definido em ${res.data?.updated ?? 0} produtos`)
    onApplied?.()
    onOpenChange(false)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => !saving && onOpenChange(value)}
    >
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Definir o tipo dos produtos</DialogTitle>
          <DialogDescription>
            Vale para os {productIds.length} produtos marcados. O que o tipo
            antigo tinha fica guardado, e os orçamentos já feitos não mudam. Os
            produtos terceirizados continuam como estão.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="flex flex-col gap-2">
          {OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={structure === option.value}
              onClick={() => setStructure(option.value)}
              className={cn(
                'rounded-lg border p-3 text-left transition-colors',
                structure === option.value
                  ? 'border-brand-500 bg-brand-50'
                  : 'border-gray-200 hover:bg-gray-50',
              )}
            >
              <span className="block text-sm font-medium text-gray-800">
                {option.label}
              </span>
              <span className="block text-xs text-gray">
                {option.description}
              </span>
            </button>
          ))}
        </DialogBody>
        <DialogFooter>
          <Button
            type="button"
            variant="neutralGhost"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cancelar
          </Button>
          <Button type="button" onClick={apply} disabled={saving}>
            Definir tipo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
