import type { PriceRule, PricingParameters } from './types'

// A conta do preço (PR-2, PR-4), a mesma da API: a janela de precificação e o
// cadastro do material usam daqui. Centavos; percentuais em décimos de ponto

/** Tributação + custo financeiro + comissão. */
export const chargesOf = (parameters?: PricingParameters | null) =>
  parameters
    ? parameters.taxation + parameters.financialCost + parameters.commission
    : 0

/**
 * O preço variável: custo ÷ (1 − encargos − margem). Nulo quando os dois
 * passam de 100%.
 */
export const variablePriceOf = (
  cost: number,
  chargesTenths: number,
  marginTenths: number,
) => {
  const divisor = 1 - (chargesTenths + marginTenths) / 1000
  return divisor > 0 ? Math.round(cost / divisor) : null
}

/** A margem que um preço deixa depois do custo e dos encargos, em %. */
export const marginPercentOf = (
  price: number,
  cost: number,
  chargesTenths: number,
) => (1 - cost / price - chargesTenths / 1000) * 100

// O que a pessoa digita no quadro, em texto: a margem em % e o preço em reais
// com ponto ("12.34")
export type PriceForm = { rule: PriceRule; margin: string; price: string }

export const toNumber = (text: string) => Number(text.replace(',', '.')) || 0

/** O que o quadro dá: o preço a gravar, a margem informada e o que impede. */
export const priceFormOf = (
  form: PriceForm,
  cost: number | null,
  parameters?: PricingParameters | null,
) => {
  // A margem vale com uma casa (décimos de ponto), como é guardada
  const marginTenths = Math.round(toNumber(form.margin) * 10)
  if (form.rule === 'FIXED') {
    const price = Math.round(toNumber(form.price) * 100) || null
    return { price, marginTenths, problem: '' }
  }
  // Margem em branco não é margem zero: sem ela não há preço para mostrar
  if (!form.margin.trim()) return { price: null, marginTenths, problem: '' }
  const price =
    cost !== null
      ? variablePriceOf(cost, chargesOf(parameters), marginTenths)
      : null
  const problem =
    cost === null
      ? ''
      : marginTenths < 0
        ? 'Informe uma margem desejada maior ou igual a zero.'
        : price === null
          ? 'A margem desejada e os encargos passam de 100% do preço.'
          : ''
  return { price, marginTenths, problem }
}
