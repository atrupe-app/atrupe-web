'use client'

// A impressão offset do patrimônio (OF-7, área 8 §3.11.2; Maicol,
// 28/11/2026): os dados que só a impressão offset usa: o formato da folha
// que a máquina aceita, a pinça, as torres, o tira e retira, o acerto e o
// preparo por chapa, a chapa, a gravação e o custo-hora. Só aparece com a
// Gráfica offset ligada em O que a empresa faz.
//
// Era a janela "Máquinas offset" de Empresa e sistema; em 19/12/2026 passou
// para a aba Impressão do patrimônio, que abre esta configuração quando a
// máquina é de offset (Maicol): a máquina é de gráfica rápida ou de offset.

import { InfoHint } from '@/components/common/InfoHint'
import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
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

const FIELDS: { key: keyof Draft; label: string; hint?: React.ReactNode }[] = [
  {
    key: 'maxWidth',
    label: 'Folha máxima: largura (mm)',
    hint: (
      <InfoHint title="Folha da máquina">
        <p>
          Informe a maior e a menor folha que a máquina aceita. Está no manual
          da máquina.
        </p>
      </InfoHint>
    ),
  },
  { key: 'maxHeight', label: 'Folha máxima: altura (mm)' },
  {
    key: 'minWidth',
    label: 'Folha mínima: largura (mm)',
    hint: (
      <InfoHint title="Folha da máquina">
        <p>
          Informe a maior e a menor folha que a máquina aceita. Está no manual
          da máquina.
        </p>
      </InfoHint>
    ),
  },
  { key: 'minHeight', label: 'Folha mínima: altura (mm)' },
  {
    key: 'gripperMm',
    label: 'Pinça (mm)',
    hint: (
      <InfoHint title="Pinça">
        <p>
          Informe a largura da borda por onde a máquina puxa a folha, que não
          recebe impressão. Está no manual da máquina.
        </p>
      </InfoHint>
    ),
  },
  {
    key: 'towers',
    label: 'Torres (cores por passada)',
    hint: (
      <InfoHint title="Torres">
        <p>Informe quantas cores a máquina imprime de uma vez.</p>
        <p>Exemplo: uma máquina de quatro cores tem 4 torres.</p>
      </InfoHint>
    ),
  },
  {
    key: 'makereadySheetsPerPlate',
    label: 'Folhas de acerto por chapa',
    hint: (
      <InfoHint title="Folhas de acerto">
        <p>
          Informe quantas folhas, em média, são gastas para ajustar a impressão
          de cada chapa antes de valer.
        </p>
        <p>Um número aproximado serve para começar.</p>
      </InfoHint>
    ),
  },
  {
    key: 'setupMinutesPerPlate',
    label: 'Preparo por chapa (min)',
    hint: (
      <InfoHint title="Preparo por chapa">
        <p>
          Informe quantos minutos, em média, leva para montar e ajustar cada
          chapa.
        </p>
      </InfoHint>
    ),
  },
  {
    key: 'sheetsPerHour',
    label: 'Folhas por hora',
    hint: (
      <InfoHint title="Folhas por hora">
        <p>
          Informe a velocidade média do dia a dia, não a máxima do fabricante.
        </p>
      </InfoHint>
    ),
  },
  {
    key: 'plateCents',
    label: 'Chapa (R$)',
    hint: (
      <InfoHint title="Chapa">
        <p>Informe quanto a empresa paga por chapa.</p>
      </InfoHint>
    ),
  },
  {
    key: 'engravingCents',
    label: 'Gravação da chapa (R$)',
    hint: (
      <InfoHint title="Gravação da chapa">
        <p>Informe quanto custa gravar cada chapa.</p>
        <p>Se a gravação já está no preço da chapa, deixe zero.</p>
      </InfoHint>
    ),
  },
  { key: 'hourCents', label: 'Custo-hora da máquina (R$)' },
]

export function AssetOffsetTab({
  assetId,
  canEdit,
}: {
  assetId: string
  canEdit: boolean
}) {
  const [draft, setDraft] = useState<Draft>(EMPTY)
  const [saving, setSaving] = useState(false)
  const queryClient = useQueryClient()
  const { data: res } = useQuery({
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
      'Impressão offset salva',
    )
  }

  const clear = async () => {
    setSaving(true)
    done(
      await clearOffsetMachine(assetId),
      'O bem deixou de ser máquina offset',
    )
  }

  if (!current) return null

  return (
    <fieldset disabled={!canEdit || saving} className="space-y-5">
      <p className="text-sm text-gray">
        Informe os dados que a impressão offset usa nesta máquina. O cálculo do
        orçamento testa as máquinas offset e fica com a de menor custo.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FIELDS.map(({ key, label, hint }) => (
          <div key={key} className="flex flex-col gap-1.5">
            <div className="flex items-center gap-1.5">
              <Label htmlFor={`offset-${key}`}>{label}</Label>
              {hint}
            </div>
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
            {formatCurrencyToBrl(current.costBaseHourCents)}. O informado acima
            só vale se o bem ficar sem configuração produtiva.
          </>
        ) : (
          <>
            Este bem não tem configuração produtiva na Base de custos: o cálculo
            usa o custo-hora informado acima.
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
        <InfoHint title="Tira e retira">
          <p>
            Ligue se a máquina imprime frente e verso na mesma folha com um só
            jogo de chapas.
          </p>
        </InfoHint>
      </label>
      {canEdit && (
        <div className="flex flex-wrap justify-end gap-3">
          {current.offset && (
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
              !(toNumber(draft.maxWidth) > 0) ||
              !(toNumber(draft.maxHeight) > 0) ||
              !(toNumber(draft.sheetsPerHour) > 0)
            }
            onClick={save}
          >
            Salvar impressão offset
          </Button>
        </div>
      )}
    </fieldset>
  )
}
