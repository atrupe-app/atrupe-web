'use client'

// O preço de venda dentro do cadastro do material, a partir do PRO (ORG-16;
// Maicol, 31/12/2026): o quadro padrão de precificação, o mesmo da janela
// "Editar precificação". Quem confere e grava é a API.

// React / Next
import { useState } from 'react'

// Components
import { PriceBoard } from '@/app/(app-sidebar)/precificacao/components/PriceBoard'

// Types
import type {
  PriceRule,
  PricingParameters,
} from '@/app/(app-sidebar)/precificacao/types'
import {
  priceFormOf,
  type PriceForm,
} from '@/app/(app-sidebar)/precificacao/price'

export const marginText = (tenths: number | null | undefined) =>
  typeof tenths === 'number' ? (tenths / 10).toFixed(1) : ''

export type MaterialPriceResult = {
  rule: PriceRule
  // Nulo quando ainda não há preço para gravar
  price: number | null
  desiredMargin?: number
  problem: string
}

/** O que o formulário dá para gravar. */
export const materialPriceOf = (
  form: PriceForm,
  cost: number | null,
  parameters?: PricingParameters | null,
): MaterialPriceResult => {
  const result = priceFormOf(form, cost, parameters)
  if (form.rule === 'FIXED') {
    return { rule: 'FIXED', price: result.price, problem: '' }
  }
  // Sem margem digitada não há preço variável
  if (!form.margin.trim() || !cost || result.problem) {
    return { rule: 'VARIABLE', price: null, problem: result.problem }
  }
  return {
    rule: 'VARIABLE',
    price: result.price,
    desiredMargin: result.marginTenths,
    problem: '',
  }
}

interface Props {
  form: PriceForm
  onChange: (form: PriceForm) => void
  // Em centavos, com fração
  cost: number | null
  parameters?: PricingParameters | null
  unit: string
}

export function MaterialPriceFields({
  form,
  onChange,
  cost,
  parameters,
  unit,
}: Props) {
  // Só para simular o mês: não é gravado
  const [volume, setVolume] = useState('')

  return (
    <div className="rounded-lg border border-gray-200 p-4">
      <p className="mb-4 text-sm font-medium">Precificação</p>
      <PriceBoard
        form={form}
        onChange={onChange}
        cost={cost || null}
        parameters={parameters}
        unit={unit}
        hideUnit
        volume={volume}
        onVolumeChange={setVolume}
        noCostText="Informe o custo para calcular o preço de venda."
      />
    </div>
  )
}
