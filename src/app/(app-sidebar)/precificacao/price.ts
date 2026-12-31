import type { PricingParameters } from './types'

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
