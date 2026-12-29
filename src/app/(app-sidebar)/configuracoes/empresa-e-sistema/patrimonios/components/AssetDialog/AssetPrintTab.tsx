'use client'

// A impressora digital no patrimônio (Maicol, 18/12/2026), como era no
// legado: a máquina diz se imprime em cor e se imprime em preto. O produto
// que imprime nela só oferece essas cores. Os papéis não são da máquina
// (Maicol, 20/12/2026): o patrimônio guarda o custo e as configurações; o
// papel entra na composição do produto, como material.

// React
import { useEffect, useState } from 'react'

// UI
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

// Components
import { InfoHint } from '@/components/common/InfoHint'
import { SelectBasic } from '@/components/common/form/FormSelect'

// Actions / Hooks
import { deleteItemNew, getItem, putItemNew } from '@/actions/_cruds'
import { SaleQuestion, type Sale } from './PrinterSetupForm'

// Consts / Types
import type { AssetRecord } from '../../types'

// Third-party
import { toast } from 'sonner'
import { useQuery, useQueryClient } from '@tanstack/react-query'

const NONE = 'none'

type Machine = {
  id: string
  digital: {
    colorSetupId: string | null
    blackSetupId: string | null
  } | null
}

export const DIGITAL_MACHINES_KEY = ['digital-machines']

// Os nomes dizem o que cada um é (Maicol, 20/12/2026)
const COLOR_LABEL = 'Colorido (4x0, 4x4)'
const BLACK_LABEL = 'Preto e branco (1x0, 1x1)'

// A configuração que o nome indica ser a colorida ou a preta
const looksColor = (name: string) => /color|cor\b|cmyk/i.test(name)
const looksBlack = (name: string) => /pret|p&b|\bpb\b|mono/i.test(name)

export function AssetPrintTab({
  asset,
  canEdit,
}: {
  asset: AssetRecord
  canEdit: boolean
}) {
  const queryClient = useQueryClient()
  const { data, isLoading } = useQuery({
    queryKey: DIGITAL_MACHINES_KEY,
    queryFn: async () => {
      const res = await getItem({ route: '/digital/machines' })
      return res.success ? ((res.data?.data || []) as Machine[]) : []
    },
  })
  const saved = data?.find((item) => item.id === asset.id)?.digital ?? null

  // Como a empresa vende a impressão: sai do que está gravado e fica à vista
  const [sale, setSale] = useState<Sale | null>(null)
  const [color, setColor] = useState(NONE)
  const [black, setBlack] = useState(NONE)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setColor(saved?.colorSetupId || NONE)
    setBlack(saved?.blackSetupId || NONE)
    setSale(
      saved?.colorSetupId && saved?.blackSetupId
        ? 'both'
        : saved?.colorSetupId
          ? 'single'
          : saved?.blackSetupId
            ? 'black'
            : null,
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, asset.id])

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    )
  }

  if (!asset.setups.length) {
    return (
      <p className="text-sm text-gray">
        Cadastre primeiro as configurações produtivas desta máquina (por
        exemplo, &quot;Print colorido&quot; e &quot;Print preto&quot;), na aba
        Configurações produtivas. Depois volte aqui para dizer como você vende a
        impressão.
      </p>
    )
  }

  const setupOptions = asset.setups.map((setup) => ({
    value: setup.id,
    label: setup.name,
  }))
  const only = asset.setups.length === 1 ? asset.setups[0].id : NONE
  // Trocar o jeito de vender acerta as configurações: a que já estava vale;
  // sem ela, a única que existe ou a que o nome indica
  const changeSale = (next: Sale | null) => {
    setSale(next)
    if (!next) return
    const keep = (id: string) =>
      asset.setups.some((setup) => setup.id === id) ? id : NONE
    const byName = (test: (name: string) => boolean) =>
      asset.setups.find((setup) => test(setup.name))?.id || NONE
    if (next === 'single') {
      setColor(keep(color) !== NONE ? color : only)
      setBlack(NONE)
    } else if (next === 'black') {
      setBlack(
        keep(black) !== NONE
          ? black
          : only !== NONE
            ? only
            : byName(looksBlack),
      )
      setColor(NONE)
    } else {
      const nextColor = keep(color) !== NONE ? color : byName(looksColor)
      const nextBlack =
        keep(black) !== NONE && black !== nextColor ? black : byName(looksBlack)
      setColor(nextColor)
      setBlack(nextBlack === nextColor ? NONE : nextBlack)
    }
  }
  // A caixa de escolher a configuração só aparece quando há o que escolher:
  // com uma configuração só (ou duas que o nome já separa), o sistema liga
  const nameOf = (id: string) =>
    asset.setups.find((setup) => setup.id === id)?.name || ''
  const obvious =
    sale === 'both'
      ? asset.setups.length === 2 &&
        color !== NONE &&
        black !== NONE &&
        color !== black &&
        looksColor(nameOf(color)) &&
        looksBlack(nameOf(black))
      : sale === 'single'
        ? color !== NONE &&
          (asset.setups.length === 1 || looksColor(nameOf(color)))
        : black !== NONE &&
          (asset.setups.length === 1 || looksBlack(nameOf(black)))
  const missingSetup = sale === 'both' && asset.setups.length < 2
  const done = (message: string) => {
    toast.success(message)
    queryClient.invalidateQueries({ queryKey: DIGITAL_MACHINES_KEY })
    queryClient.invalidateQueries({ queryKey: ['product-digital-print'] })
  }

  const save = async () => {
    if (!sale) {
      toast.error('Marque como você vende a impressão desta máquina.')
      return
    }
    const incomplete =
      sale === 'both'
        ? color === NONE || black === NONE || color === black
        : sale === 'single'
          ? color === NONE
          : black === NONE
    if (incomplete) {
      toast.error(
        sale === 'both'
          ? 'Escolha uma configuração para o colorido e outra para o preto e branco.'
          : 'Escolha a configuração usada na impressão.',
      )
      return
    }
    setSaving(true)
    const res = await putItemNew({
      route: `/digital/machines/${asset.id}`,
      data: {
        colorSetupId: sale === 'black' || color === NONE ? null : color,
        blackSetupId: sale === 'single' || black === NONE ? null : black,
      },
    })
    setSaving(false)
    if (!res.success) {
      toast.error(res.message || 'Não foi possível gravar a impressora.')
      return
    }
    done('Impressora digital gravada')
  }

  const clear = async () => {
    setSaving(true)
    const res = await deleteItemNew({
      route: `/digital/machines/${asset.id}`,
    })
    setSaving(false)
    if (!res.success) {
      toast.error(res.message || 'Não foi possível alterar a impressora.')
      return
    }
    done('Esta máquina deixou de ser impressora digital')
  }

  return (
    <fieldset disabled={!canEdit || saving} className="space-y-5">
      <div className="flex items-center gap-1.5 text-xs text-gray">
        Como funciona
        <InfoHint title="Impressora digital">
          <p>Diga como você vende a impressão desta máquina.</p>
          <p>
            Os produtos que imprimem nela passam a oferecer só essas cores. Os
            papéis você escolhe em cada produto, na composição.
          </p>
        </InfoHint>
      </div>

      <SaleQuestion value={sale} onChange={changeSale} />

      {missingSetup && (
        <p className="text-sm text-warning-700">
          Para vender o colorido e o preto e branco com valores separados, a
          máquina precisa de duas configurações produtivas. Cadastre a que falta
          em Configurações produtivas.
        </p>
      )}

      {sale && !missingSetup && obvious && (
        <dl className="grid grid-cols-1 gap-x-6 gap-y-1 text-sm md:grid-cols-2">
          {sale !== 'black' && (
            <div className="flex flex-wrap gap-1.5">
              <dt className="font-medium text-gray-800">{COLOR_LABEL}:</dt>
              <dd className="text-gray">{nameOf(color)}</dd>
            </div>
          )}
          {sale !== 'single' && (
            <div className="flex flex-wrap gap-1.5">
              <dt className="font-medium text-gray-800">{BLACK_LABEL}:</dt>
              <dd className="text-gray">{nameOf(black)}</dd>
            </div>
          )}
        </dl>
      )}

      {sale && !missingSetup && !obvious && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {sale !== 'black' && (
            <SelectBasic
              name="print-color-setup"
              label={COLOR_LABEL}
              requiredMark
              labelSuffix={
                <InfoHint title="Configuração da impressão">
                  <p>
                    Escolha a configuração produtiva desta máquina que traz o
                    custo dessa impressão.
                  </p>
                </InfoHint>
              }
              placeholder="Escolha a configuração"
              value={color === NONE ? '' : color}
              onChange={setColor}
              options={setupOptions}
            />
          )}
          {sale !== 'single' && (
            <SelectBasic
              name="print-black-setup"
              label={BLACK_LABEL}
              requiredMark
              labelSuffix={
                <InfoHint title="Configuração da impressão">
                  <p>
                    Escolha a configuração produtiva desta máquina que traz o
                    custo da impressão só em preto.
                  </p>
                </InfoHint>
              }
              placeholder="Escolha a configuração"
              value={black === NONE ? '' : black}
              onChange={setBlack}
              options={setupOptions}
            />
          )}
        </div>
      )}

      <div className="flex flex-wrap justify-end gap-2">
        {saved && (
          <Button
            type="button"
            variant="neutralOutline"
            isLoading={saving}
            onClick={clear}
          >
            Não é impressora digital
          </Button>
        )}
        <Button type="button" isLoading={saving} onClick={save}>
          Salvar impressora
        </Button>
      </div>
    </fieldset>
  )
}
