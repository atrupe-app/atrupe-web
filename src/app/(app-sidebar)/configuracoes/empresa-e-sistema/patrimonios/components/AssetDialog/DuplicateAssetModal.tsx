'use client'

// Duplicar o patrimônio (Maicol, 24/12/2026): a segunda máquina igual nasce
// com o cadastro, os custos e as configurações da primeira. A caixa "ligar"
// junta as duas: um custo e um preço só, para vender o trabalho sem escolher
// a máquina. É o caminho fácil para o que antes pedia criar um grupo de bens.

import { useEffect, useRef, useState } from 'react'

// UI
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { RequiredMark } from '@/components/ui/label'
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
import { CompositionsWarning } from '../CompositionsWarning'

// Actions
import { duplicateAsset } from '@/actions/asset'

// Types
import type { AssetComposition, AssetRecord } from '../../types'

// Third-party
import { toast } from 'sonner'
import { useQueryClient } from '@tanstack/react-query'

interface Props {
  asset: AssetRecord
  open: boolean
  onOpenChange: (open: boolean) => void
  // O bem novo, para a janela abrir nele
  onDuplicated: (asset: AssetRecord) => void
}

export function DuplicateAssetModal({
  asset,
  open,
  onOpenChange,
  onDuplicated,
}: Props) {
  const queryClient = useQueryClient()
  const [name, setName] = useState('')
  const [link, setLink] = useState(false)
  const [saving, setSaving] = useState(false)
  // Trava na hora do clique: dois cliques seguidos gravavam duas vezes, como
  // no lançamento de custo (30/12/2026)
  const savingRef = useRef(false)
  // As composições que passam a usar as duas máquinas: pede o ok
  const [conflict, setConflict] = useState<AssetComposition[]>()

  useEffect(() => {
    if (!open) return
    setName(`${asset.name} 2`)
    setLink(false)
    setConflict(undefined)
  }, [open, asset.name])

  const submit = async () => {
    if (savingRef.current) return
    savingRef.current = true
    setSaving(true)
    const res = await duplicateAsset({
      id: asset.id,
      name,
      link,
      confirmed: !!conflict,
    }).finally(() => {
      savingRef.current = false
      setSaving(false)
    })
    if (!res.success || !res.data) {
      if (res.compositions.length) return setConflict(res.compositions)
      return toast.error(res.message)
    }
    toast.success(
      link
        ? `${res.data.name} criado e ligado a ${asset.name}`
        : `${res.data.name} criado`,
    )
    queryClient.invalidateQueries({ queryKey: ['assets'] })
    queryClient.invalidateQueries({ queryKey: ['asset'] })
    queryClient.invalidateQueries({ queryKey: ['asset-groups'] })
    queryClient.invalidateQueries({ queryKey: ['pricing-items'] })
    onOpenChange(false)
    onDuplicated(res.data)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>Duplicar {asset.name}</DialogTitle>
          <DialogDescription>
            O novo patrimônio nasce com o mesmo cadastro, os mesmos custos e as
            mesmas configurações. A foto e as leituras não são copiadas.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="duplicate-name" className="text-sm font-medium">
              Nome do novo patrimônio
              <RequiredMark />
            </label>
            <Input
              id="duplicate-name"
              value={name}
              maxLength={120}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          {asset.detailed && (
            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-gray-200 p-3">
              <Checkbox
                className="mt-0.5"
                checked={link}
                onCheckedChange={(value) => {
                  setLink(value === true)
                  setConflict(undefined)
                }}
              />
              <span>
                <span className="block text-sm font-medium text-gray-900">
                  Ligar os dois equipamentos
                </span>
                <span className="block text-sm text-gray">
                  Eles passam a ter um custo e um preço só, e o trabalho é
                  vendido sem escolher a máquina.
                </span>
              </span>
            </label>
          )}
          {conflict && (
            <CompositionsWarning
              compositions={conflict}
              message={`Estas composições usam ${asset.name} e passam a usar os dois equipamentos juntos. Confirme para duplicar e ligar:`}
            />
          )}
        </DialogBody>
        <DialogFooter>
          <Button
            type="button"
            variant="neutralOutline"
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            isLoading={saving}
            disabled={!name.trim()}
            onClick={submit}
          >
            {conflict ? 'Confirmar e duplicar' : 'Duplicar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
