'use client'

// A impressora de gráfica rápida sem configuração (Maicol, 19/12/2026):
// "preciso simplificar muito". Em vez de a pessoa montar à mão as
// configurações produtivas e os custos, ela responde como vende a impressão
// desta máquina e o volume, e o sistema monta uma configuração
// por tipo de print e a impressora digital. A pergunta é como vende, e não o
// que a máquina faz: "toda impressora colorida faz preto e branco, mas nem
// sempre as pessoas vendem o preto e branco, às vezes contam só impressão".
// Os custos não entram aqui: são de cadastro livre, como no legado, uma
// linha por suprimento no Centro de custos (valor e durabilidade), no grupo
// dele. Aparece na seção Impressão da tela do patrimônio, enquanto a máquina
// não tem configuração produtiva.

import { useState } from 'react'
import { toast } from 'sonner'
import { IconCheck } from '@tabler/icons-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { RequiredMark } from '@/components/ui/label'
import { InfoHint } from '@/components/common/InfoHint'
import { putItemNew } from '@/actions/_cruds'
import { createAssetSetup } from '@/actions/asset'
import { cn } from '@/lib/utils'

import type { AssetRecord } from '../../types'

// Tempo por print, em minutos: cerca de 30 por minuto. Só a agenda usa
const MINUTES_PER_PRINT = 0.03

type Mode = 'color' | 'black'
type ModeRow = {
  key: Mode
  label: string
  setup: string
  abbreviation: string
}
const COLOR: ModeRow = {
  key: 'color',
  label: 'Colorido',
  setup: 'Print colorido',
  abbreviation: 'cor',
}
const BLACK: ModeRow = {
  key: 'black',
  label: 'Preto e branco',
  setup: 'Print preto',
  abbreviation: 'pb',
}
// O que a empresa vende nesta máquina (Maicol, 20/12/2026): o colorido, o
// preto e branco, ou os dois. Quem vende só o colorido tem um valor só
export type Sale = 'both' | 'single' | 'black'
const OPTIONS: { key: Mode; label: string; description: string }[] = [
  {
    key: 'color',
    label: 'Colorido (4x0, 4x4)',
    description: 'Impressão em cores, frente ou frente e verso.',
  },
  {
    key: 'black',
    label: 'Preto e branco (1x0, 1x1)',
    description: 'Impressão só em preto, frente ou frente e verso.',
  },
]
const ROWS: Record<Sale, ModeRow[]> = {
  both: [COLOR, BLACK],
  single: [COLOR],
  black: [BLACK],
}
const saleOf = (color: boolean, black: boolean): Sale | null =>
  color && black ? 'both' : color ? 'single' : black ? 'black' : null

// A pergunta de como a empresa vende a impressão: fica à vista ao montar a
// impressora e depois, na seção Impressão. Marca um ou os dois
export function SaleQuestion({
  value,
  onChange,
}: {
  value: Sale | null
  onChange: (value: Sale | null) => void
}) {
  const marked: Record<Mode, boolean> = {
    color: value === 'both' || value === 'single',
    black: value === 'both' || value === 'black',
  }
  return (
    <section className="space-y-3">
      <div className="flex items-center gap-1.5">
        <h3 className="text-sm font-semibold text-gray-800">
          Como você vende a impressão desta máquina?
          <RequiredMark />
        </h3>
        <InfoHint title="Como você vende">
          <p>
            Marque pelo que a sua empresa cobra, e não pelo que a máquina é
            capaz de fazer. Pode marcar os dois.
          </p>
        </InfoHint>
      </div>
      <div
        role="group"
        aria-label="Como você vende a impressão"
        className="grid gap-2 sm:grid-cols-2"
      >
        {OPTIONS.map((option) => {
          const checked = marked[option.key]
          return (
            <button
              key={option.key}
              type="button"
              role="checkbox"
              aria-checked={checked}
              onClick={() => {
                const next = { ...marked, [option.key]: !checked }
                onChange(saleOf(next.color, next.black))
              }}
              className={cn(
                'flex items-start gap-3 rounded-lg border p-3 text-left transition-colors',
                'border-gray-200 bg-white hover:bg-gray-50',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
                checked && 'border-brand-500 bg-brand-50 hover:bg-brand-50',
              )}
            >
              <span
                aria-hidden
                className={cn(
                  'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border border-gray-400 bg-white',
                  checked && 'border-brand-500 bg-brand-500 text-white',
                )}
              >
                {/* eslint-disable-next-line no-restricted-syntax -- marca de controle, fora da escala */}
                {checked && <IconCheck size={12} stroke={3} />}
              </span>
              <span className="flex flex-col gap-1">
                <span className="text-sm font-medium text-gray-800">
                  {option.label}
                </span>
                <span className="text-xs text-gray">{option.description}</span>
              </span>
            </button>
          )
        })}
      </div>
      {value === 'both' && (
        <p className="text-xs text-gray">Cada um tem o seu valor de venda.</p>
      )}
      {value === 'single' && (
        <p className="text-xs text-gray">
          A impressão tem um valor só. Marque também o preto e branco se ele
          tiver outro valor.
        </p>
      )}
    </section>
  )
}

const toNumber = (value: string) => Number(String(value).replace(',', '.')) || 0

export function PrinterSetupForm({
  asset: initial,
  canEdit,
  onDone,
}: {
  asset: AssetRecord
  canEdit: boolean
  // A impressora montada (ou a parte que deu para montar)
  onDone: () => void
}) {
  const [sale, setSale] = useState<Sale | null>(null)
  const [volume, setVolume] = useState<Record<Mode, string>>({
    color: '',
    black: '',
  })
  const [saving, setSaving] = useState(false)

  const modes = sale ? ROWS[sale] : []
  const ready =
    modes.length > 0 && modes.every((mode) => toNumber(volume[mode.key]) > 0)

  const save = async () => {
    setSaving(true)
    let asset = initial
    const finish = (complete: boolean, message?: string) => {
      setSaving(false)
      if (complete) toast.success('Impressora configurada')
      else {
        toast.error(
          `Faltou uma parte: ${message || 'tente de novo'}. O que já foi gravado aparece na tela.`,
        )
      }
      onDone()
    }

    const setupIds: Partial<Record<Mode, string>> = {}
    for (const mode of modes) {
      const setup = await createAssetSetup({
        assetId: asset.id,
        setup: {
          name: mode.setup,
          abbreviation: mode.abbreviation,
          unit: 'UN',
          timePerUnit: MINUTES_PER_PRINT,
          monthlyProductivity: toNumber(volume[mode.key]),
        },
      })
      if (!setup.success || !setup.data) return finish(false, setup.message)
      asset = setup.data
      const id = asset.setups.find((item) => item.name === mode.setup)?.id
      if (!id) return finish(false, 'a configuração do print')
      setupIds[mode.key] = id
    }
    const printer = await putItemNew({
      route: `/digital/machines/${asset.id}`,
      data: {
        colorSetupId: setupIds.color ?? null,
        blackSetupId: setupIds.black ?? null,
      },
    })
    finish(printer.success, printer.message)
  }

  return (
    <fieldset disabled={saving || !canEdit} className="space-y-6">
      <SaleQuestion value={sale} onChange={setSale} />

      {/* O volume vem por último. Os custos não são perguntados aqui (Maicol,
          19/12/2026: "algo como tinha no legado, pra cadastro livre"): cada
          suprimento é uma linha do Centro de custos, com o valor e a
          durabilidade, no grupo dele */}
      {modes.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-1.5">
            <h3 className="text-sm font-semibold text-gray-800">Volume</h3>
            <InfoHint title="Volume">
              <p>Informe quantos prints a máquina faz por mês, em média.</p>
              <p>
                Um número aproximado serve para começar; dá para corrigir
                depois.
              </p>
            </InfoHint>
          </div>
          <div className="space-y-2">
            {modes.map((mode) => (
              <div
                key={mode.setup}
                className="flex flex-wrap items-end gap-4 rounded-lg border border-gray-200 p-3"
              >
                <p className="w-[150px] pb-2 text-sm font-medium text-gray-800">
                  {mode.label}
                </p>
                <div className="w-[150px] space-y-1.5">
                  <label
                    htmlFor={`printer-volume-${mode.key}`}
                    className="text-sm font-medium"
                  >
                    Prints por mês
                    <RequiredMark />
                  </label>
                  <Input
                    id={`printer-volume-${mode.key}`}
                    inputMode="numeric"
                    placeholder="Ex.: 10000"
                    value={volume[mode.key]}
                    onChange={(event) =>
                      setVolume((current) => ({
                        ...current,
                        [mode.key]: event.target.value,
                      }))
                    }
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="text-sm text-gray">
            Os custos da máquina (toner, cilindro, manutenção, contrato) são
            lançados depois de salvar, no Centro de custos logo abaixo, um por
            linha.
          </p>
        </section>
      )}

      <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
        <Button
          type="button"
          isLoading={saving}
          disabled={!ready}
          onClick={save}
        >
          Salvar impressora
        </Button>
      </div>
    </fieldset>
  )
}
