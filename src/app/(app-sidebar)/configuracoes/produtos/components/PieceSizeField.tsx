'use client'

// O tamanho da peça do produto de gráfica rápida no LITE (Maicol,
// 20/12/2026): "folha inteira vem com a medida da folha, ou impressão
// personalizada onde eu coloco a medida". O tamanho é do produto, e não um
// campo solto do orçamento.
//
// - Folha inteira: a peça tem a medida do papel escolhido (impressão A4,
//   A3). O orçamento não pede medida.
// - Impressão personalizada: a medida da peça pronta, em mm (cartão de
//   visita 90 × 50). Em branco, o tamanho muda a cada pedido e o vendedor
//   informa no orçamento.

import { Input } from '@/components/ui/input'
import { InfoHint } from '@/components/common/InfoHint'
import { cn } from '@/lib/utils'

export type PieceMode = 'sheet' | 'custom'
export type PieceSize = { mode: PieceMode; width: string; height: string }

const OPTIONS: { value: PieceMode; title: string; text: string }[] = [
  {
    value: 'sheet',
    title: 'Folha inteira',
    text: 'A peça tem a medida do papel, como na impressão A4 ou A3.',
  },
  {
    value: 'custom',
    title: 'Impressão personalizada',
    text: 'A peça tem outra medida, como o cartão de visita ou o panfleto.',
  },
]

/** Milímetros digitados; nulo em branco ou inválido. */
export const pieceMm = (value: string) => {
  const number = Number(value.trim().replace(',', '.'))
  return value.trim() !== '' && Number.isFinite(number) && number > 0
    ? number
    : null
}

/** O que vai para o servidor: a medida fixa, ou a medida livre no pedido. */
export const pieceSizeBody = (size: PieceSize) => {
  const width = size.mode === 'custom' ? pieceMm(size.width) : null
  const height = size.mode === 'custom' ? pieceMm(size.height) : null
  const fixed = width !== null && height !== null
  return {
    width: fixed ? width : null,
    height: fixed ? height : null,
    freePieceSize: size.mode === 'custom' && !fixed,
  }
}

export function PieceSizeField({
  value,
  onChange,
  disabled,
}: {
  value: PieceSize
  onChange: (next: PieceSize) => void
  disabled?: boolean
}) {
  const filled = pieceMm(value.width) !== null && pieceMm(value.height) !== null
  return (
    <fieldset disabled={disabled} className="w-full space-y-3">
      <div className="flex items-center gap-1.5">
        <h4 className="type-card-title">Tamanho da peça</h4>
        <InfoHint title="Tamanho da peça">
          <p>
            Escolha Folha inteira quando a peça é o próprio papel, como na
            impressão A4 ou A3.
          </p>
          <p>
            Escolha Impressão personalizada quando a peça tem outra medida e
            informe a largura e a altura da peça pronta, depois do corte.
          </p>
          <p>
            Se o tamanho muda a cada pedido, deixe a medida em branco: o
            vendedor informa no orçamento.
          </p>
        </InfoHint>
      </div>
      <div
        role="radiogroup"
        aria-label="Tamanho da peça"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2"
      >
        {OPTIONS.map((option) => {
          const on = value.mode === option.value
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={on}
              className={cn(
                'rounded-lg border p-3 text-left',
                on
                  ? 'border-brand-300 bg-brand-50'
                  : 'border-gray-200 bg-white hover:bg-gray-50',
              )}
              onClick={() => onChange({ ...value, mode: option.value })}
            >
              <span
                className={cn(
                  'block text-sm font-medium',
                  on ? 'text-brand-700' : 'text-gray-900',
                )}
              >
                {option.title}
              </span>
              <span className="block text-xs text-gray">{option.text}</span>
            </button>
          )
        })}
      </div>
      {value.mode === 'custom' && (
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex w-[140px] flex-col gap-1.5">
            <label
              htmlFor="piece-width"
              className="text-sm font-medium text-gray-700"
            >
              Largura (mm)
            </label>
            <Input
              id="piece-width"
              inputMode="decimal"
              placeholder="Ex.: 90"
              value={value.width}
              onChange={(event) =>
                onChange({ ...value, width: event.target.value })
              }
            />
          </div>
          <div className="flex w-[140px] flex-col gap-1.5">
            <label
              htmlFor="piece-height"
              className="text-sm font-medium text-gray-700"
            >
              Altura (mm)
            </label>
            <Input
              id="piece-height"
              inputMode="decimal"
              placeholder="Ex.: 50"
              value={value.height}
              onChange={(event) =>
                onChange({ ...value, height: event.target.value })
              }
            />
          </div>
          <p className="basis-full text-xs text-gray">
            {filled
              ? 'A peça tem sempre esta medida. O orçamento não pede largura nem altura.'
              : 'Em branco, o tamanho muda a cada pedido: o vendedor informa a largura e a altura no orçamento.'}
          </p>
        </div>
      )}
    </fieldset>
  )
}
