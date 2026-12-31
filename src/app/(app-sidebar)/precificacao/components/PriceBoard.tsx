'use client'

// O quadro "Editar precificação" do Figma (PR-2, PR-4), sem estado e sem
// gravar: a regra, a margem e o preço de um lado; do outro, o resumo, a
// estimativa do mês e a composição do preço. É o mesmo na janela da
// Precificação, no patrimônio, no material, no produto e no processo (Maicol,
// 31/12/2026). Não mostra "markup" (DC-13).

// React / Next
import { createPortal } from 'react-dom'

// UI
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ICON_SIZE } from '@/components/ui/icon'
import { FeaturedIcon } from '@/components/ui/featured-icon'

// Components
import { InfoHint } from '@/components/common/InfoHint'
import { formatCents, parseCents, typeBrl } from '@/components/common/BrlInput'

// Types
import type { PriceRule, PricingParameters } from '../types'
import { chargesOf, priceFormOf, toNumber, type PriceForm } from '../price'

// Hooks / Store / Consts
import { cn, formatCurrencyToBrl } from '@/lib/utils'

// Icons
import {
  IconCircle,
  IconPercentage,
  IconCurrencyReal,
  IconCircleCheckFilled,
} from '@tabler/icons-react'

// O que foi digitado no campo de valor, em reais com ponto ("12.34"); sem
// algarismo, vazio
const typedReais = (text: string) => {
  const cents = typeBrl(text)
  return cents ? (parseCents(cents) / 100).toFixed(2) : ''
}
const percentText = (value: number | null) =>
  value === null ? '-' : `${value.toFixed(1).replace('.', ',')}%`

interface Props {
  form: PriceForm
  onChange: (form: PriceForm) => void
  // Em centavos, com fração; nulo sem custo
  cost: number | null
  parameters?: PricingParameters | null
  // Sem ele, a linha do setor não aparece
  sector?: string
  unit: string
  // A unidade já é um campo da tela em volta
  hideUnit?: boolean
  volume: string
  onVolumeChange: (volume: string) => void
  // Quem grava exige o custo (a rota da Precificação)
  needsCost?: boolean
  // O que dizer quando ainda não há custo, no lugar das frases do quadro
  noCostText?: string
  // Onde desenhar a "Estimativa do mês", quando a tela em volta a quer
  // noutro lugar
  estimateSlot?: HTMLElement | null
  // Dentro de uma página: as colunas seguem a largura do lugar onde o quadro
  // está, e não a da janela (com o menu aberto sobra menos)
  fit?: boolean
}

export function PriceBoard({
  form,
  onChange,
  cost,
  parameters,
  sector,
  unit,
  hideUnit,
  volume,
  onVolumeChange,
  needsCost,
  noCostText,
  estimateSlot,
  fit,
}: Props) {
  const { rule } = form
  const chargesTenths = chargesOf(parameters)
  const { price: effectivePrice, problem: variableProblem } = priceFormOf(
    form,
    cost,
    parameters,
  )
  const variablePrice = rule === 'VARIABLE' ? effectivePrice : null

  const share = (tenths: number) =>
    effectivePrice ? Math.round((effectivePrice * tenths) / 1000) : null
  const taxValue = share(parameters?.taxation || 0)
  const financialValue = share(parameters?.financialCost || 0)
  const commissionValue = share(parameters?.commission || 0)
  const profitValue =
    effectivePrice && cost !== null
      ? effectivePrice -
        cost -
        (taxValue || 0) -
        (financialValue || 0) -
        (commissionValue || 0)
      : null
  const pct = (value: number | null) =>
    value === null || !effectivePrice ? null : (value / effectivePrice) * 100

  const rows = [
    {
      label: 'Preço de venda',
      percent: effectivePrice ? 100 : null,
      value: effectivePrice,
      tone: 'text-blue-600',
    },
    {
      label: 'Custo',
      percent: pct(cost),
      value: cost,
      tone: 'text-warning-600',
    },
    {
      label: 'Tributação',
      percent: parameters ? parameters.taxation / 10 : null,
      value: taxValue,
      tone: 'text-error-700',
    },
    {
      label: 'Custo financeiro',
      percent: parameters ? parameters.financialCost / 10 : null,
      value: financialValue,
      tone: 'text-error-700',
    },
    {
      label: 'Comissão',
      percent: parameters ? parameters.commission / 10 : null,
      value: commissionValue,
      tone: 'text-error-700',
    },
    {
      label: 'Lucro',
      percent: pct(profitValue),
      value: profitValue,
      tone:
        profitValue !== null && profitValue < 0
          ? 'text-error-700'
          : 'text-success-700',
    },
  ]

  const monthly = toNumber(volume)
  const monthlyCost = cost !== null && monthly ? cost * monthly : null
  const monthlySale =
    effectivePrice && monthly ? effectivePrice * monthly : null

  // Ao trocar a regra, o campo que ainda está vazio parte do que a tela
  // mostra; o que já tem valor fica como está
  const pickRule = (next: PriceRule) => {
    const margin =
      profitValue !== null && effectivePrice
        ? (profitValue / effectivePrice) * 100
        : null
    onChange({
      ...form,
      rule: next,
      ...(next === 'FIXED' && !form.price && effectivePrice
        ? { price: (effectivePrice / 100).toFixed(2) }
        : {}),
      ...(next === 'VARIABLE' && !form.margin && margin !== null && margin >= 0
        ? { margin: margin.toFixed(1) }
        : {}),
    })
  }

  const options: {
    value: PriceRule
    label: string
    Icon: typeof IconPercentage
  }[] = [
    { value: 'VARIABLE', label: 'Preço variável', Icon: IconPercentage },
    { value: 'FIXED', label: 'Preço fixo', Icon: IconCurrencyReal },
  ]

  // Custo e venda do mês pela média de venda (PT-12). Dentro de outra tela,
  // o quadro pode ser desenhado fora do corpo (no alto da seção do patrimônio)
  const estimateCard = (
    <div className="overflow-hidden rounded-lg border border-gray-200">
      <p className="border-b border-gray-200 bg-white px-4 py-3 text-center text-sm font-medium text-gray-700">
        Estimativa do mês
      </p>
      <div className="flex items-center justify-between border-b border-gray-100 px-4 py-2.5 text-sm">
        <span className="text-gray-900">Custo</span>
        <span className="font-medium text-warning-600">
          {monthlyCost === null ? '-' : formatCurrencyToBrl(monthlyCost)}
        </span>
      </div>
      <div className="flex items-center justify-between px-4 py-2.5 text-sm">
        <span className="text-gray-900">Venda</span>
        <span className="font-medium text-blue-600">
          {monthlySale === null ? '-' : formatCurrencyToBrl(monthlySale)}
        </span>
      </div>
      {!monthly && (
        <p className="border-t border-gray-100 px-4 py-2 text-xs text-gray">
          Informe a média de venda do mês para ver a estimativa.
        </p>
      )}
    </div>
  )

  // Do que o preço é feito, numa barra (o "Composição do preço sugerido" do
  // Figma): custo, encargos e lucro, nas cores do resumo. No patrimônio
  // (24/12/2026) e na janela da Precificação (25/12/2026): o mesmo desenho
  const barParts = [
    { label: 'Custo', percent: rows[1].percent, color: 'bg-warning-500' },
    {
      label: 'Encargos',
      percent: effectivePrice ? chargesTenths / 10 : null,
      color: 'bg-error-400',
    },
    {
      label: 'Lucro',
      percent: rows[5].percent,
      color: 'bg-success-500',
    },
  ].filter(
    (part): part is { label: string; percent: number; color: string } =>
      part.percent !== null && part.percent > 0,
  )
  const priceBar = (
    <div className="overflow-hidden rounded-lg border border-gray-200">
      <p className="border-b border-gray-200 bg-white px-4 py-3 text-center text-sm font-medium text-gray-700">
        Composição do preço
      </p>
      {effectivePrice && barParts.length ? (
        <div className="space-y-3 px-4 py-4">
          <div
            role="img"
            aria-label={barParts
              .map((part) => `${part.label} ${percentText(part.percent)}`)
              .join(', ')}
            className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full"
          >
            {barParts.map((part) => (
              <span
                key={part.label}
                className={cn('h-full', part.color)}
                style={{ width: `${part.percent}%` }}
              />
            ))}
          </div>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {barParts.map((part) => (
              <li key={part.label} className="flex items-center gap-1.5">
                <span
                  aria-hidden
                  className={cn('h-2.5 w-2.5 rounded-sm', part.color)}
                />
                <span className="text-gray-700">{part.label}</span>
                <span className="font-medium tabular-nums text-gray-900">
                  {percentText(part.percent)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="px-4 py-3 text-sm text-gray">
          Aparece quando há custo e preço.
        </p>
      )}
    </div>
  )

  const board = (
    <div
      className={cn(
        'grid grid-cols-1 gap-6',
        fit
          ? '[@container(min-width:780px)]:grid-cols-[1fr_360px]'
          : 'lg:grid-cols-[1fr_360px]',
      )}
    >
      <div className="space-y-5">
        {/* A regra: variável calcula o preço pelo lucro, fixo calcula o
                  lucro pelo preço (PR-2) */}
        <div className="flex items-center gap-1.5 text-xs text-gray">
          Preço variável ou fixo
          <InfoHint title="Preço variável ou fixo">
            <p>
              <strong>Variável:</strong> você informa a margem que quer e o
              sistema sugere o preço.
            </p>
            <p>
              <strong>Fixo:</strong> você informa o preço que quer cobrar.
            </p>
          </InfoHint>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {options.map(({ value, label, Icon }) => {
            const selected = rule === value
            return (
              <button
                key={value}
                type="button"
                aria-pressed={selected}
                onClick={() => pickRule(value)}
                className={cn(
                  'flex items-center gap-3 rounded-lg border bg-white p-3 text-left transition-colors',
                  selected
                    ? 'border-brand bg-success-25'
                    : 'border-gray-200 hover:border-gray-300',
                )}
              >
                <FeaturedIcon
                  tone={selected ? 'brand' : 'neutral'}
                  size="sm"
                  Icon={Icon}
                />
                <span className="flex-1 text-sm font-medium text-gray-900">
                  {label}
                </span>
                {selected ? (
                  <IconCircleCheckFilled
                    size={ICON_SIZE.md}
                    className="text-brand-600"
                    aria-hidden="true"
                  />
                ) : (
                  <IconCircle
                    size={ICON_SIZE.md}
                    className="text-gray-300"
                    aria-hidden="true"
                  />
                )}
              </button>
            )
          })}
        </div>

        {sector !== undefined && (
          <div className="flex flex-col">
            <Label htmlFor="pricing-sector" className="mb-2">
              Setor
            </Label>
            <Input id="pricing-sector" value={sector} disabled />
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {!hideUnit && (
            <div className="flex flex-col">
              <Label htmlFor="pricing-unit" className="mb-2">
                Unidade comercial
              </Label>
              <Input id="pricing-unit" value={unit} disabled />
            </div>
          )}
          <div className="flex flex-col">
            {/* Volume mensal (17/11/2026, P-21): o mesmo número do
                      patrimônio, aqui só para simular o mês; não grava */}
            <div className="flex items-center gap-1.5 mb-2">
              <Label htmlFor="pricing-volume">Volume mensal</Label>
              <InfoHint title="Volume mensal">
                <p>
                  Informe um volume para simular o resultado do mês nesta
                  janela. Não é gravado.
                </p>
              </InfoHint>
            </div>
            <Input
              id="pricing-volume"
              type="number"
              min={0}
              step="0.01"
              inputMode="decimal"
              placeholder="para simular o mês"
              endAdornment={
                <span className="whitespace-nowrap text-sm text-gray">
                  {unit}
                </span>
              }
              value={volume}
              onChange={(event) => onVolumeChange(event.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col">
            {/* Margem desejada no preço variável; no fixo, a margem
                      que o preço dá (17/11/2026). "Lucro" fica para o R$ */}
            <div className="flex items-center gap-1.5 mb-2">
              <Label htmlFor="pricing-profit">
                {rule === 'FIXED' ? 'Margem atual' : 'Margem desejada'}
              </Label>
              <InfoHint title="Margem">
                <p>Informe quanto você quer que sobre do preço, em %.</p>
                <p>
                  No preço fixo, o campo só mostra a margem do preço informado.
                </p>
              </InfoHint>
            </div>
            <Input
              id="pricing-profit"
              type="number"
              min={0}
              step="0.1"
              inputMode="decimal"
              endAdornment={<span className="text-sm text-gray">%</span>}
              disabled={rule === 'FIXED'}
              value={
                rule === 'FIXED'
                  ? profitValue !== null && effectivePrice
                    ? ((profitValue / effectivePrice) * 100).toFixed(1)
                    : ''
                  : form.margin
              }
              onChange={(event) =>
                onChange({ ...form, margin: event.target.value })
              }
            />
          </div>
          <div className="flex flex-col">
            <Label htmlFor="pricing-price" className="mb-2">
              Preço de venda
            </Label>
            <Input
              id="pricing-price"
              // O campo de valor padrão: os algarismos entram pelos
              // centavos, sem digitar vírgula (30/12/2026). O estado
              // continua em reais com ponto, como as contas desta janela
              inputMode="numeric"
              startAdornment={<span className="text-sm">R$</span>}
              disabled={rule === 'VARIABLE'}
              placeholder="0,00"
              value={
                rule === 'VARIABLE'
                  ? variablePrice === null
                    ? ''
                    : formatCents(variablePrice)
                  : form.price === ''
                    ? ''
                    : formatCents(Math.round(toNumber(form.price) * 100))
              }
              onChange={(event) =>
                onChange({ ...form, price: typedReais(event.target.value) })
              }
            />
          </div>
        </div>

        {cost === null && (
          <p className="text-sm text-gray">
            {noCostText ||
              (needsCost
                ? 'Este item ainda não tem custo calculado. O preço pode ser definido quando o custo aparecer.'
                : rule === 'VARIABLE'
                  ? 'Sem custo não há como calcular o preço pela margem desejada. Use o preço fixo, ou monte a composição para o custo aparecer.'
                  : 'Sem custo, o resumo não mostra a margem. O preço fixo pode ser gravado mesmo assim.')}
          </p>
        )}
        {variableProblem && (
          <p className="text-sm text-error-700">{variableProblem}</p>
        )}
      </div>

      <div
        className={
          fit
            ? 'grid content-start gap-4 [@container(min-width:560px)]:grid-cols-2 [@container(min-width:780px)]:grid-cols-1'
            : 'space-y-4'
        }
      >
        {/* O resumo decompõe o preço nos quatro parâmetros oficiais
                  (PR-4), em % do preço e em R$ */}
        <div className="overflow-hidden rounded-lg border border-gray-200">
          <p className="border-b border-gray-200 bg-white px-4 py-3 text-center text-sm font-medium text-gray-700">
            Resumo de precificação
          </p>
          {rows.map((row, index) => (
            <div
              key={row.label}
              className={cn(
                'flex items-center justify-between gap-3 px-4 py-2.5 text-sm',
                index < rows.length - 1 && 'border-b border-gray-100',
              )}
            >
              <span className="text-gray-900">{row.label}</span>
              <span className="flex items-center gap-4">
                <span className="w-14 text-right text-gray">
                  {percentText(row.percent)}
                </span>
                <span className={cn('w-24 text-right font-medium', row.tone)}>
                  {row.value === null ? '-' : formatCurrencyToBrl(row.value)}
                </span>
              </span>
            </div>
          ))}
        </div>

        {estimateSlot ? (
          createPortal(
            <div className="space-y-4">
              {estimateCard}
              {priceBar}
            </div>,
            estimateSlot,
          )
        ) : (
          <div className="space-y-4">
            {estimateCard}
            {priceBar}
          </div>
        )}
      </div>
    </div>
  )
  // A largura que conta é a do lugar onde o quadro está, não a da janela
  return fit ? (
    <div className="[container-type:inline-size]">{board}</div>
  ) : (
    board
  )
}
