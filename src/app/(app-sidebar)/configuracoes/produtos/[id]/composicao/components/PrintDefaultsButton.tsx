'use client'

// O padrão da gráfica (Maicol, 19/12/2026): a sangria e as folhas de acerto
// ficam onde são usadas, numa engrenagem no canto do quadro "Papéis e cores"
// do produto, e não mais em "O que a empresa faz". O padrão é da empresa:
// vale para todos os produtos. Só aparece para quem edita a configuração da
// empresa.

import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { IconSettings } from '@tabler/icons-react'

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
import { Input } from '@/components/ui/input'
import { PermissionGate } from '@/components/common/PermissionGate'
import { getItem, updateItemNew } from '@/actions/_cruds'
import { usePlanErrorToast } from '@/hooks/usePlanErrorToast'

type PrintDefaults = {
  printBleedMm: number | null
  printSetupSheets: number | null
}

const QUERY_KEY = ['company-business-lines']
const COMPANY_EDIT = ['company_settings:company:edit']

const numberOrNull = (value: string) =>
  value.trim() === '' ? null : Number(value.replace(',', '.'))

export function PrintDefaultsButton({ onSaved }: { onSaved?: () => void }) {
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [bleed, setBleed] = useState('')
  const [setup, setSetup] = useState('')
  const queryClient = useQueryClient()
  const { notifyActionError } = usePlanErrorToast()

  const { data } = useQuery({
    staleTime: 60_000,
    queryKey: QUERY_KEY,
    queryFn: async () => {
      const res = await getItem({ route: '/company/business-lines' })
      return res.success ? (res.data as PrintDefaults) : null
    },
  })
  useEffect(() => {
    if (!data || !open) return
    setBleed(data.printBleedMm === null ? '' : String(data.printBleedMm))
    setSetup(
      data.printSetupSheets === null ? '' : String(data.printSetupSheets),
    )
  }, [data, open])

  const changed =
    !!data &&
    (numberOrNull(bleed) !== data.printBleedMm ||
      numberOrNull(setup) !== data.printSetupSheets)

  const save = async () => {
    setSaving(true)
    const res = await updateItemNew({
      route: '/company/business-lines',
      data: {
        printBleedMm: numberOrNull(bleed),
        printSetupSheets: numberOrNull(setup),
      },
    })
    setSaving(false)
    if (!res.success) {
      notifyActionError(res)
      return
    }
    queryClient.setQueryData(QUERY_KEY, res.data)
    queryClient.invalidateQueries({ queryKey: ['print-settings'] })
    toast.success('Padrão da gráfica salvo')
    setOpen(false)
    onSaved?.()
  }

  return (
    <PermissionGate permissions={COMPANY_EDIT}>
      <Button
        type="button"
        variant="neutralOutline"
        LeftIcon={IconSettings}
        aria-label="Padrão da gráfica"
        title="Padrão da gráfica"
        onClick={() => setOpen(true)}
      />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Padrão da gráfica</DialogTitle>
            <DialogDescription>
              A sangria e as folhas de acerto que entram na contagem de folhas.
              Vale para todos os produtos da empresa, não só para este.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-wrap items-end gap-4">
            <div className="flex-[1_0_150px] space-y-1.5">
              <label
                htmlFor="print-default-bleed"
                className="text-sm font-medium"
              >
                Sangria por lado (mm)
              </label>
              <Input
                id="print-default-bleed"
                type="number"
                min={0}
                max={20}
                step="0.5"
                placeholder="2"
                value={bleed}
                onChange={(event) => setBleed(event.target.value)}
              />
            </div>
            <div className="flex-[1_0_150px] space-y-1.5">
              <label
                htmlFor="print-default-setup"
                className="text-sm font-medium"
              >
                Folhas de acerto por trabalho
              </label>
              <Input
                id="print-default-setup"
                type="number"
                min={0}
                step="1"
                placeholder="0"
                value={setup}
                onChange={(event) => setSetup(event.target.value)}
              />
            </div>
          </DialogBody>
          <DialogFooter>
            <Button
              type="button"
              variant="neutralOutline"
              onClick={() => setOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="button" onClick={save} disabled={!changed || saving}>
              Salvar padrão
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PermissionGate>
  )
}
