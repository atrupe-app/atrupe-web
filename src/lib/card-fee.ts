import type { PaymentConditionsType } from '@/types/settings/paymentCondition'

/**
 * A taxa da operadora de um recebimento, pela taxa cadastrada na condição de
 * pagamento (a mesma regra do custo previsto da venda): em %, a linha N vale
 * para a venda em N parcelas, sobre o valor recebido; sem a linha N, vale a
 * última. Em R$ (boleto), o valor por parcela. Em centavos.
 */
export function suggestedCardFee(
  condition: PaymentConditionsType | undefined,
  received: number,
  parts = 1,
): number {
  const rows = [...(condition?.installments ?? [])]
  if (!rows.length || !(received > 0)) return 0
  if (condition?.costType === 'VALUE') {
    return Math.min(Math.round(rows[0].operatorFeeRate || 0), received)
  }
  const rate =
    rows[Math.min(Math.max(parts, 1), rows.length) - 1].operatorFeeRate || 0
  return Math.round((received * rate) / 100)
}

/**
 * A taxa de várias parcelas recebidas de uma vez (01/01/2027): a soma da taxa
 * de cada uma, a mesma conta de baixar uma por vez.
 */
export const suggestedCardFeeOfAll = (
  condition: PaymentConditionsType | undefined,
  values: number[],
  parts = 1,
): number =>
  values.reduce(
    (sum, value) => sum + suggestedCardFee(condition, value, parts),
    0,
  )

/**
 * A forma é cartão, de crédito ou de débito? Vale o tipo da forma (CRD, DEB);
 * na forma sem tipo, o nome.
 */
export function isCardCondition(
  condition: PaymentConditionsType | undefined,
): boolean {
  const code = condition?.paymentMethod?.code
  if (code) return code === 'CRD' || code === 'DEB'
  const plain = (condition?.paymentMethod?.name ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
  return plain.includes('cartao')
}
