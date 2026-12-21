'use client'

// O que a empresa faz (Maicol, 27/11/2026). Gráfica e locação são ligadas
// aqui, na empresa, e não nos setores: quem não liga não vê papel nem locação
// em tela nenhuma. O plano libera o recurso; esta chave diz se a empresa
// trabalha com aquilo. A API tira o recurso da sessão quando a chave está
// desligada, então o menu e as telas seguem sozinhos.
//
// A locação entrou em 28/11/2026, com o tipo Locação do produto, e a offset
// no mesmo dia, só no plano com a Base de custos (PRO): com ela ligada
// aparecem as máquinas offset e o cálculo do trabalho no orçamento.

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
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { getItem, updateItemNew } from '@/actions/_cruds'
import { useRefreshCompanySession } from '@/hooks/useRefreshCompanySession'
import { usePlanErrorToast } from '@/hooks/usePlanErrorToast'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'

type Lines = {
  worksWithQuickPrint: boolean
  worksWithOffset: boolean
  worksWithRental: boolean
}
type BusinessLines = Lines & {
  // O padrão da gráfica (antes era do setor): vazio = o do sistema
  printBleedMm: number | null
  printSetupSheets: number | null
}

const LINES: {
  key: keyof Lines
  title: string
  description: string
  // O recurso de plano que a linha pede; sem ele, a linha não aparece
  feature?: string
}[] = [
  {
    key: 'worksWithQuickPrint',
    title: 'Gráfica rápida',
    description:
      'Impressão em folha: cartão de visita, panfleto, impressão A4. Libera o cadastro de Papéis e o tipo Produto de gráfica, com papel, sangria, folhas de acerto e a contagem de folhas.',
  },
  // A offset é do PRO: o cálculo usa a Base de custos (28/11/2026)
  {
    key: 'worksWithOffset',
    title: 'Gráfica offset',
    feature: 'cost_base',
    description:
      'Impressão offset: tiragem, cores, chapas e tira e retira. Libera as máquinas offset e o cálculo do trabalho no orçamento, com a escolha da máquina de menor custo.',
  },
  {
    key: 'worksWithRental',
    title: 'Locação',
    description:
      'Aluguel de outdoor, painel de LED, estruturas e mobiliário. Libera o tipo Locação no produto, vendido por período, com a reserva do bem e os dados do ponto.',
  },
]

const QUERY_KEY = ['company-business-lines']

export function BusinessLinesDialog() {
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState<string | null>(null)
  const queryClient = useQueryClient()
  const { refresh } = useRefreshCompanySession()
  const { notifyActionError } = usePlanErrorToast()
  const { hasFeature } = usePlanFeatures()

  const { data } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: async () => {
      const res = await getItem({ route: '/company/business-lines' })
      return res.success ? (res.data as BusinessLines) : null
    },
    enabled: open,
  })
  const [bleed, setBleed] = useState('')
  const [setup, setSetup] = useState('')
  useEffect(() => {
    if (!data) return
    setBleed(data.printBleedMm === null ? '' : String(data.printBleedMm))
    setSetup(
      data.printSetupSheets === null ? '' : String(data.printSetupSheets),
    )
  }, [data])

  const numberOrNull = (value: string) =>
    value.trim() === '' ? null : Number(value.replace(',', '.'))
  const printChanged =
    !!data &&
    (numberOrNull(bleed) !== data.printBleedMm ||
      numberOrNull(setup) !== data.printSetupSheets)

  const savePrint = async () => {
    setSaving('print')
    const res = await updateItemNew({
      route: '/company/business-lines',
      data: {
        printBleedMm: numberOrNull(bleed),
        printSetupSheets: numberOrNull(setup),
      },
    })
    setSaving(null)
    if (!res.success) {
      notifyActionError(res)
      return
    }
    queryClient.setQueryData(QUERY_KEY, res.data)
    queryClient.invalidateQueries({ queryKey: ['print-settings'] })
    toast.success('Padrão da gráfica salvo')
  }

  const change = async (key: keyof Lines, value: boolean) => {
    setSaving(key)
    const res = await updateItemNew({
      route: '/company/business-lines',
      data: { [key]: value },
    })
    if (!res.success) {
      setSaving(null)
      notifyActionError(res)
      return
    }
    queryClient.setQueryData(QUERY_KEY, res.data)
    // O menu e as telas leem os recursos da sessão
    await refresh()
    queryClient.invalidateQueries()
    setSaving(null)
    toast.success(value ? 'Recurso ligado' : 'Recurso desligado')
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" RightIcon={IconArrowRight} className="w-full">
          Configurar
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>O que a sua empresa faz</DialogTitle>
          <DialogDescription>
            Ligue só o que a sua empresa trabalha. O que ficar desligado não
            aparece nos cadastros nem no menu, e nada do que já foi cadastrado é
            apagado: volta a aparecer quando você ligar de novo.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="flex flex-col gap-3">
          {LINES.filter(
            (line) => !line.feature || hasFeature(line.feature),
          ).map((line) => (
            <label
              key={line.key}
              className="flex cursor-pointer items-start justify-between gap-4 rounded-lg border border-gray-200 p-4"
            >
              <span className="space-y-1">
                <span className="block text-sm font-semibold text-gray-800">
                  {line.title}
                </span>
                <span className="block text-sm text-gray">
                  {line.description}
                </span>
              </span>
              <Switch
                checked={!!data?.[line.key]}
                disabled={!data || saving === line.key}
                onCheckedChange={(value) => change(line.key, value)}
              />
            </label>
          ))}
          {/* No PRO o padrão da gráfica fica onde é usado: na engrenagem do
              quadro Papéis e cores do produto (Maicol, 19/12/2026) */}
          {data?.worksWithQuickPrint && !hasFeature('cost_base') && (
            <div className="space-y-3 rounded-lg border border-gray-200 p-4">
              <div>
                <p className="text-sm font-semibold text-gray-800">
                  Padrão da gráfica
                </p>
                <p className="text-sm text-gray">
                  A sangria e as folhas de acerto que valem na contagem de
                  folhas. O produto e o item do orçamento podem trocar. Vazio,
                  vale a sangria de 2 mm por lado e nenhuma folha de acerto.
                </p>
              </div>
              <div className="flex flex-wrap items-end gap-4">
                <div className="flex-[1_0_150px] space-y-1.5">
                  <label htmlFor="print-bleed" className="text-sm font-medium">
                    Sangria por lado (mm)
                  </label>
                  <Input
                    id="print-bleed"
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
                  <label htmlFor="print-setup" className="text-sm font-medium">
                    Folhas de acerto por trabalho
                  </label>
                  <Input
                    id="print-setup"
                    type="number"
                    min={0}
                    step="1"
                    placeholder="0"
                    value={setup}
                    onChange={(event) => setSetup(event.target.value)}
                  />
                </div>
                <Button
                  type="button"
                  variant="neutralOutline"
                  onClick={savePrint}
                  disabled={!printChanged || saving === 'print'}
                >
                  Salvar padrão
                </Button>
              </div>
            </div>
          )}
        </DialogBody>
        <DialogFooter>
          <Button type="button" onClick={() => setOpen(false)}>
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
