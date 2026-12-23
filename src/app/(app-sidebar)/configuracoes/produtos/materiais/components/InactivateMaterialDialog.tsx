'use client'

// Inativar o material (05/10/2026): ele sai das composições em que está, então
// o diálogo mostra a lista de onde é usado e pede a confirmação. Reativar não
// devolve o material às composições.

import { useState } from 'react'

// UI
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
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

// Types
import type { Material } from '../types'

// Actions
import { getMaterialUsage, setMaterialActive } from '@/actions/materials'

// Third-party
import { toast } from 'sonner'
import { useQuery, useQueryClient } from '@tanstack/react-query'

// Icons

interface Props {
  material: Material
  open: boolean
  onOpenChange: (open: boolean) => void
  onDone: () => void
}

export function InactivateMaterialDialog({
  material,
  open,
  onOpenChange,
  onDone,
}: Props) {
  const queryClient = useQueryClient()
  const [saving, setSaving] = useState(false)
  const inactivating = material.active

  const { data, isLoading } = useQuery({
    queryKey: ['material-usage', material.id],
    queryFn: () => getMaterialUsage({ materialId: material.id }),
    enabled: open && inactivating,
  })
  // Quem fica sem material vem primeiro (Maicol, 18/12/2026)
  const usage = [...(data?.data || [])].sort(
    (x, y) => Number(!!y.alone) - Number(!!x.alone),
  )
  const without = usage.filter((item) => item.alone).length

  const confirm = async () => {
    setSaving(true)
    // O servidor tira o material das composições na mesma transação em
    // que o inativa
    const res = await setMaterialActive({
      id: material.id,
      active: !inactivating,
    })
    setSaving(false)
    if (!res.success) {
      toast.error(res.message)
      return
    }
    toast.success(inactivating ? 'Material inativado' : 'Material reativado')
    queryClient.invalidateQueries({ queryKey: ['materials'] })
    queryClient.invalidateQueries({ queryKey: ['assembly'] })
    queryClient.invalidateQueries({ queryKey: ['process-detail'] })
    onOpenChange(false)
    onDone()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <div className="flex items-center gap-4">
            <DialogTitle>
              {inactivating
                ? `Inativar ${material.name}?`
                : `Reativar ${material.name}?`}
            </DialogTitle>
            <DialogDescription className="sr-only">
              Confirmação para inativar ou reativar o material.
            </DialogDescription>
          </div>
        </DialogHeader>
        <DialogBody className="space-y-4">
          {!inactivating ? (
            <p className="text-sm text-gray">
              Ele volta a aparecer para escolher em composições e vendas. As
              composições de onde ele saiu não o recebem de volta sozinhas.
            </p>
          ) : isLoading ? (
            <p className="text-sm text-gray">Procurando onde ele é usado…</p>
          ) : usage.length === 0 ? (
            <p className="text-sm text-gray">
              Ele não está em nenhuma composição. Deixa de aparecer para
              escolher em composições e vendas.
            </p>
          ) : (
            <>
              <p className="text-sm text-gray">
                Ele está em {usage.length}{' '}
                {usage.length === 1 ? 'composição' : 'composições'} e vai sair
                de todas. Os orçamentos já feitos não mudam.
              </p>
              {without > 0 && (
                <p className="rounded-lg border border-warning-200 bg-warning-25 px-3 py-2 text-sm text-gray-800">
                  {without === 1
                    ? 'Em 1 delas ele é o único material da etapa. Ela fica sem material até você escolher outro.'
                    : `Em ${without} delas ele é o único material da etapa. Elas ficam sem material até você escolher outro.`}
                </p>
              )}
              <ul className="max-h-64 divide-y divide-gray-100 overflow-y-auto rounded-lg border border-gray-200">
                {usage.map((item, index) => (
                  <li
                    key={`${item.kind}-${item.name}-${item.stage}-${index}`}
                    className="flex items-center justify-between gap-3 px-3 py-2"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-gray-800">
                        {item.name}
                      </span>
                      <span className="block text-xs text-gray">
                        Etapa {item.stage}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      {item.alone && (
                        <Badge variant="warningLight">Fica sem material</Badge>
                      )}
                      <Badge variant="neutralLight">
                        {item.kind === 'PRODUCT' ? 'Produto' : 'Processo'}
                      </Badge>
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="neutralOutline">
              Cancelar
            </Button>
          </DialogClose>
          <Button
            type="button"
            variant={inactivating ? 'error' : 'default'}
            isLoading={saving}
            disabled={inactivating && isLoading}
            onClick={confirm}
          >
            {inactivating
              ? usage.length
                ? 'Retirar e inativar'
                : 'Inativar'
              : 'Reativar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
