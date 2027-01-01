'use client'

// O quadro "Editar precificação" do Figma (PR-2, PR-4), sem estado e sem
// gravar: a regra, a margem e o preço de um lado; do outro, o resumo, a
// estimativa do mês e a composição do preço. É o mesmo na janela da
// Precificação, no patrimônio e no material (Maicol, 31/12/2026). No produto
// e no processo, que não têm preço variável ou fixo próprio, entra só o
// resumo (`summaryOnly`, 01/01/2027). Não mostra "markup" (DC-13).

// React / Next
import { createPortal } from 'react-dom'

// Charts
import { CompositionBar } from '@/components/common/charts/CompositionBar'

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

// O desenho dos quadros de resumo, o mesmo aqui e no patrimônio (Maicol,
// 01/01/2027: "muito branca, pouco contraste nas linhas"). Só o que o sistema
// já usa: a faixa cinza do cabeçalho das janelas no título e a linha das
// tabelas entre os valores
export const SUMMARY_CARD =
  'overflow-hidden rounded-lg border border-gray-300 bg-white'
export const SUMMARY_TITLE =
  'border-b border-gray-300 bg-gray-100 px-4 py-2.5 text-sm font-semibold text-gray-900'
export const SUMMARY_ROW =
  'flex items-center justify-between gap-3 px-4 py-2.5 text-sm'
export const SUMMARY_LINE = 'border-b border-gray-200'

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
  // O volume do mês e a "Estimativa do mês": só no patrimônio, onde o volume
  // já vem da carga de produção. Na janela e no material começava sempre
  // vazio e não dizia nada (Maicol, 01/01/2027)
  withEstimate?: boolean
  volume?: string
  onVolumeChange?: (volume: string) => void
  // Quem grava exige o custo (a rota da Precificação)
  needsCost?: boolean
  // O que dizer quando ainda não há custo, no lugar das frases do quadro
  noCostText?: string
  // Onde desenhar a "Estimativa do mês", quando a tela em volta a quer
  // noutro lugar
  estimateSlot?: HTMLElement | null
  // Só o resumo e a composição do preço, sem os campos (01/01/2027): no
  // produto e no processo, que não têm preço variável ou fixo próprio
  summaryOnly?: boolean
}

export function PriceBoard({
  form,
  onChange,
  cost,
  parameters,
  sector,
  unit,
  hideUnit,
  withEstimate,
  volume = '',
  onVolumeChange,
  needsCost,
  noCostText,
  estimateSlot,
  summaryOnly,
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
    <div className={cn(SUMMARY_CARD, 'flex flex-1 flex-col')}>
      <p className={SUMMARY_TITLE}>Estimativa do mês</p>
      <div className={cn(SUMMARY_ROW, SUMMARY_LINE, 'flex-1')}>
        <span className="text-gray-900">Custo</span>
        <span className="font-medium text-warning-600">
          {monthlyCost === null ? '-' : formatCurrencyToBrl(monthlyCost)}
        </span>
      </div>
      <div className={cn(SUMMARY_ROW, 'flex-1')}>
        <span className="text-gray-900">Venda</span>
        <span className="font-medium text-blue-600">
          {monthlySale === null ? '-' : formatCurrencyToBrl(monthlySale)}
        </span>
      </div>
      {!monthly && (
        <p className="border-t border-gray-200 px-4 py-2 text-xs text-gray">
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
    <div className={cn(SUMMARY_CARD, 'flex flex-1 flex-col')}>
      <p className={SUMMARY_TITLE}>Composição do preço</p>
      {effectivePrice && barParts.length ? (
        <CompositionBar parts={barParts} className="my-auto px-4 py-4" />
      ) : (
        <p className="px-4 py-3 text-sm text-gray">
          Aparece quando há custo e preço.
        </p>
      )}
    </div>
  )

  // O resumo decompõe o preço nos quatro parâmetros oficiais (PR-4), em %
  // do preço e em R$
  const summaryCard = (
    <div className={cn(SUMMARY_CARD, 'flex flex-1 flex-col')}>
      <p className={SUMMARY_TITLE}>Resumo de precificação</p>
      {rows.map((row, index) => (
        <div
          key={row.label}
          className={cn(
            SUMMARY_ROW,
            'flex-1',
            index < rows.length - 1 && SUMMARY_LINE,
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
  )

  // Sem os campos: o resumo e a barra lado a lado, pela largura do lugar
  if (summaryOnly) {
    return (
      <div className="[container-type:inline-size]">
        <div className="grid content-start items-start gap-4 [@container(min-width:620px)]:grid-cols-2">
          {summaryCard}
          {priceBar}
        </div>
      </div>
    )
  }

  const board = (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
      <div className="flex flex-col gap-5">
        {/* A regra: variável calcula o preço pelo lucro, fixo calcula o
                  lucro pelo preço (PR-2) */}
        <div>
          <div className="mb-2 flex items-center gap-1.5">
            <span className="text-sm font-medium text-gray-900">
              Preço variável ou fixo
            </span>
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                      ? 'border-brand-500 bg-brand-50'
                      : 'border-gray-300 hover:bg-gray-50',
                  )}
                >
                  <FeaturedIcon
                    tone={selected ? 'brand' : 'neutral'}
                    size="sm"
                    Icon={Icon}
                    // No cartão marcado o fundo já é o tom da marca
                    className={selected ? 'bg-white' : undefined}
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
        </div>

        {(sector !== undefined || !hideUnit || withEstimate) && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {sector !== undefined && (
              <div className="flex flex-col">
                <Label htmlFor="pricing-sector" className="mb-2">
                  Setor
                </Label>
                <Input id="pricing-sector" value={sector} disabled />
              </div>
            )}
            {!hideUnit && (
              <div className="flex flex-col">
                <Label htmlFor="pricing-unit" className="mb-2">
                  Unidade comercial
                </Label>
                <Input id="pricing-unit" value={unit} disabled />
              </div>
            )}
            {withEstimate && (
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
                  onChange={(event) => onVolumeChange?.(event.target.value)}
                />
              </div>
            )}
          </div>
        )}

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

        {/* A composição do preço fecha o quadro (Maicol, 01/01/2027): embaixo
            dos campos quando eles são poucos, na largura toda na janela. No
            patrimônio ela sobe com a estimativa */}
        {!withEstimate && sector === undefined && priceBar}
      </div>

      <div className="flex flex-col gap-4">
        {summaryCard}

        {withEstimate &&
          (estimateSlot ? (
            createPortal(
              <div className="space-y-4">
                {estimateCard}
                {priceBar}
              </div>,
              estimateSlot,
            )
          ) : (
            <>
              {estimateCard}
              {priceBar}
            </>
          ))}
      </div>

      {!withEstimate && sector !== undefined && (
        <div className="flex lg:col-span-2">{priceBar}</div>
      )}
    </div>
  )
  return board
}
