'use client'

// As máquinas offset (OF-7, área 8 §3.11.2; Maicol, 28/11/2026): os dados
// que só a impressão offset usa, guardados no patrimônio: o formato da
// folha que a máquina aceita, a pinça, as torres, o tira e retira, o acerto
// e o preparo por chapa, a chapa, a gravação e o custo-hora. Só aparece com
// a Gráfica offset ligada em O que a empresa faz.

import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { IconArrowRight } from '@tabler/icons-react'

import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { SelectBasic } from '@/components/common/form/FormSelect'
import {
  clearOffsetMachine,
  getOffsetMachines,
  saveOffsetMachine,
  type OffsetMachineConfig,
} from '@/actions/offset'
import { formatCurrencyToBrl } from '@/lib/utils'

type Draft = Record<
  Exclude<keyof OffsetMachineConfig, 'workAndTurn'>,
  string
> & { workAndTurn: boolean }

const EMPTY: Draft = {
  maxWidth: '',
  maxHeight: '',
  minWidth: '',
  minHeight: '',
  gripperMm: '10',
  towers: '4',
  workAndTurn: true,
  makereadySheetsPerPlate: '50',
  setupMinutesPerPlate: '10',
  sheetsPerHour: '',
  plateCents: '',
  engravingCents: '',
  hourCents: '',
}

const MONEY = ['plateCents', 'engravingCents', 'hourCents'] as const

const toNumber = (value: string) => Number(String(value).replace(',', '.')) || 0

const toDraft = (config: OffsetMachineConfig): Draft => ({
  maxWidth: String(config.maxWidth),
  maxHeight: String(config.maxHeight),
  minWidth: String(config.minWidth),
  minHeight: String(config.minHeight),
  gripperMm: String(config.gripperMm),
  towers: String(config.towers),
  workAndTurn: config.workAndTurn,
  makereadySheetsPerPlate: String(config.makereadySheetsPerPlate),
  setupMinutesPerPlate: String(config.setupMinutesPerPlate),
  sheetsPerHour: String(config.sheetsPerHour),
  // Na tela, em reais
  plateCents: String(config.plateCents / 100).replace('.', ','),
  engravingCents: String(config.engravingCents / 100).replace('.', ','),
  hourCents: String(config.hourCents / 100).replace('.', ','),
})

const FIELDS: { key: keyof Draft; label: string }[] = [
  { key: 'maxWidth', label: 'Folha máxima: largura (mm)' },
  { key: 'maxHeight', label: 'Folha máxima: altura (mm)' },
  { key: 'minWidth', label: 'Folha mínima: largura (mm)' },
  { key: 'minHeight', label: 'Folha mínima: altura (mm)' },
  { key: 'gripperMm', label: 'Pinça (mm)' },
  { key: 'towers', label: 'Torres (cores por passada)' },
  { key: 'makereadySheetsPerPlate', label: 'Folhas de acerto por chapa' },
  { key: 'setupMinutesPerPlate', label: 'Preparo por chapa (min)' },
  { key: 'sheetsPerHour', label: 'Folhas por hora' },
  { key: 'plateCents', label: 'Chapa (R$)' },
  { key: 'engravingCents', label: 'Gravação da chapa (R$)' },
  { key: 'hourCents', label: 'Custo-hora da máquina (R$)' },
]

export function OffsetMachinesDialog() {
  const [open, setOpen] = useState(false)
  const [assetId, setAssetId] = useState('')
  const [draft, setDraft] = useState<Draft>(EMPTY)
  const [saving, setSaving] = useState(false)
  const queryClient = useQueryClient()
  const { data: res } = useQuery({
    enabled: open,
    queryKey: ['offset-machines'],
    queryFn: () => getOffsetMachines(),
  })
  const machines = res?.data ?? []
  const current = machines.find((item) => item.id === assetId) ?? null

  useEffect(() => {
    setDraft(current?.offset ? toDraft(current.offset) : EMPTY)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assetId, res])

  const done = (
    result: { success: boolean; message: string },
    text: string,
  ) => {
    setSaving(false)
    if (!result.success) return toast.error(result.message)
    toast.success(text)
    queryClient.invalidateQueries({ queryKey: ['offset-machines'] })
    queryClient.invalidateQueries({ queryKey: ['offset-plan'] })
  }

  const save = async () => {
    setSaving(true)
    const config = Object.fromEntries(
      FIELDS.map(({ key }) => [
        key,
        (MONEY as readonly string[]).includes(key)
          ? Math.round(toNumber(draft[key] as string) * 100)
          : toNumber(draft[key] as string),
      ]),
    ) as unknown as OffsetMachineConfig
    done(
      await saveOffsetMachine(assetId, {
        ...config,
        workAndTurn: draft.workAndTurn,
      }),
      'Máquina offset gravada',
    )
  }

  const clear = async () => {
    setSaving(true)
    done(
      await clearOffsetMachine(assetId),
      'O bem deixou de ser máquina offset',
    )
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="link" RightIcon={IconArrowRight}>
          Configurar
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Máquinas offset</DialogTitle>
          <DialogDescription>
            Escolha a máquina do patrimônio e informe os dados que a impressão
            offset usa. O cálculo do orçamento testa as máquinas e fica com a de
            menor custo.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="max-h-[65vh] space-y-5 overflow-y-auto">
          {!machines.length ? (
            <p className="text-sm text-gray">
              Nenhuma máquina no patrimônio. Cadastre a impressora offset em
              Patrimônios e volte aqui.
            </p>
          ) : (
            <SelectBasic
              name="offset-machine"
              label="Máquina do patrimônio"
              placeholder="Escolher a máquina"
              value={assetId || undefined}
              options={machines.map((item) => ({
                value: item.id,
                label: item.offset ? `${item.name} · offset` : item.name,
              }))}
              onChange={(value) => setAssetId(String(value))}
            />
          )}
          {current && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                {FIELDS.map(({ key, label }) => (
                  <div key={key} className="flex flex-col gap-1.5">
                    <Label htmlFor={`offset-${key}`}>{label}</Label>
                    <Input
                      id={`offset-${key}`}
                      inputMode="decimal"
                      value={draft[key] as string}
                      onChange={(event) =>
                        setDraft((value) => ({
                          ...value,
                          [key]: event.target.value,
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
              <p className="text-xs text-gray">
                {typeof current.costBaseHourCents === 'number' ? (
                  <>
                    O custo-hora usado no cálculo é o da Base de custos:{' '}
                    {formatCurrencyToBrl(current.costBaseHourCents)}. O
                    informado acima só vale se o bem ficar sem configuração
                    produtiva.
                  </>
                ) : (
                  <>
                    Este bem não tem configuração produtiva na Base de custos: o
                    cálculo usa o custo-hora informado acima.
                  </>
                )}
              </p>
              <label className="flex items-center gap-3 text-sm text-gray-800">
                <Switch
                  checked={draft.workAndTurn}
                  onCheckedChange={(checked) =>
                    setDraft((value) => ({ ...value, workAndTurn: checked }))
                  }
                />
                Aceita tira e retira (um jogo de chapas para frente e verso)
              </label>
            </>
          )}
        </DialogBody>
        <DialogFooter>
          {current?.offset && (
            <Button
              type="button"
              variant="neutralOutline"
              disabled={saving}
              onClick={clear}
            >
              Não é máquina offset
            </Button>
          )}
          <Button
            type="button"
            isLoading={saving}
            disabled={
              !current ||
              !(toNumber(draft.maxWidth) > 0) ||
              !(toNumber(draft.maxHeight) > 0) ||
              !(toNumber(draft.sheetsPerHour) > 0)
            }
            onClick={save}
          >
            Gravar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
