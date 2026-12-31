'use client'

// O preço de venda dentro do cadastro do material, a partir do PRO (ORG-16;
// Maicol, 31/12/2026): do custo e da margem sai o preço, como na janela de
// precificação. A conta é a mesma, e quem confere e grava é a API.

// UI
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

// Components
import { InfoHint } from '@/components/common/InfoHint'
import { SelectBasic } from '@/components/common/form/FormSelect'
import { formatCents, parseCents, typeBrl } from '@/components/common/BrlInput'

// Types
import type {
  PriceRule,
  PricingParameters,
} from '@/app/(app-sidebar)/precificacao/types'
import {
  chargesOf,
  marginPercentOf,
  variablePriceOf,
} from '@/app/(app-sidebar)/precificacao/price'

// Em texto, como a pessoa digita. A margem em %, o preço em reais
export type MaterialPriceForm = {
  rule: PriceRule
  margin: string
  price: string
}

const ruleOptions = [
  { value: 'VARIABLE', label: 'Preço variável' },
  { value: 'FIXED', label: 'Preço fixo' },
]

const percent = (value: number) => value.toFixed(1).replace('.', ',')
export const marginText = (tenths: number | null | undefined) =>
  typeof tenths === 'number' ? percent(tenths / 10) : ''
const marginTenthsOf = (text: string) => {
  const number = Number(text.trim().replace(',', '.'))
  return text.trim() && Number.isFinite(number) && number >= 0
    ? Math.round(number * 10)
    : null
}

export type MaterialPriceResult = {
  rule: PriceRule
  // Nulo quando ainda não há preço para gravar
  price: number | null
  desiredMargin?: number
  problem: string
}

/** O que o formulário dá: o preço a gravar, ou o que o impede. */
export const materialPriceOf = (
  form: MaterialPriceForm,
  cost: number | null,
  parameters?: PricingParameters | null,
): MaterialPriceResult => {
  if (form.rule === 'FIXED') {
    return { rule: 'FIXED', price: parseCents(form.price) || null, problem: '' }
  }
  const margin = marginTenthsOf(form.margin)
  if (margin === null || !cost) {
    return { rule: 'VARIABLE', price: null, problem: '' }
  }
  const price = variablePriceOf(cost, chargesOf(parameters), margin)
  return {
    rule: 'VARIABLE',
    price,
    desiredMargin: margin,
    problem:
      price === null
        ? 'A margem desejada e os encargos passam de 100% do preço.'
        : '',
  }
}

interface Props {
  form: MaterialPriceForm
  onChange: (form: MaterialPriceForm) => void
  // Em centavos, com fração
  cost: number | null
  parameters?: PricingParameters | null
}

export function MaterialPriceFields({
  form,
  onChange,
  cost,
  parameters,
}: Props) {
  const fixed = form.rule === 'FIXED'
  const result = materialPriceOf(form, cost, parameters)
  const fixedMargin =
    fixed && result.price && cost
      ? percent(marginPercentOf(result.price, cost, chargesOf(parameters)))
      : ''
  const belowCost = !!result.price && !!cost && result.price < cost

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-3">
        <SelectBasic
          name="material-price-rule"
          label="Tipo de preço"
          labelSuffix={
            <InfoHint title="Preço variável ou fixo">
              <p>
                <strong>Variável:</strong> você informa a margem que quer e o
                sistema sugere o preço.
              </p>
              <p>
                <strong>Fixo:</strong> você informa o preço que quer cobrar.
              </p>
            </InfoHint>
          }
          options={ruleOptions}
          value={form.rule}
          onChange={(value) => {
            if (!value || value === form.rule) return
            // Ao passar para o fixo, começa do preço que estava na tela
            onChange({
              ...form,
              rule: value as PriceRule,
              ...(value === 'FIXED' && result.price
                ? { price: formatCents(result.price) }
                : {}),
              ...(value === 'VARIABLE' && fixedMargin
                ? { margin: fixedMargin }
                : {}),
            })
          }}
        />
        <div className="flex flex-col">
          <Label htmlFor="material-margin" className="mb-2">
            {fixed ? 'Margem atual' : 'Margem desejada'}
          </Label>
          <Input
            id="material-margin"
            inputMode="decimal"
            placeholder="0,0"
            endAdornment={<span className="text-sm">%</span>}
            disabled={fixed}
            value={fixed ? fixedMargin : form.margin}
            onChange={(event) =>
              onChange({
                ...form,
                margin: event.target.value.replace(/[^\d.,]/g, ''),
              })
            }
          />
        </div>
        <div className="flex flex-col">
          <Label htmlFor="material-price" className="mb-2">
            Preço de venda
          </Label>
          <Input
            id="material-price"
            inputMode="numeric"
            placeholder="0,00"
            startAdornment={<span className="text-sm">R$</span>}
            disabled={!fixed}
            value={
              fixed ? form.price : result.price ? formatCents(result.price) : ''
            }
            onChange={(event) =>
              onChange({ ...form, price: typeBrl(event.target.value) })
            }
          />
        </div>
      </div>
      {result.problem ? (
        <p className="text-sm text-error-700">{result.problem}</p>
      ) : belowCost ? (
        <p className="text-sm text-warning-700">
          O preço de venda está abaixo do custo.
        </p>
      ) : (
        !cost && (
          <p className="text-sm text-gray">
            Informe o custo para calcular o preço de venda.
          </p>
        )
      )}
    </div>
  )
}
