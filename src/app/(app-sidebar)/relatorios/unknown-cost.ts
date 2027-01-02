// O custo que não se conhece nos relatórios de resultado (Maicol,
// 02/01/2027): o item vendido sem custo gravado não conta como custo zero.
// Onde nada do custo é conhecido, a tela mostra `-` no lugar de R$ 0,00
// (valor não calculado nunca vira R$ 0,00), e um aviso diz quanto das vendas
// está sem custo.
//
// Fica sem custo conhecido o produto sem composição e sem custo no cadastro,
// e o terceirizado ou o material vendido antes de o custo ser gravado na
// venda. A API manda esse valor junto com o custo (`unknownCostValue`)

import { formatCurrencyToBrl } from '@/lib/utils'

/** O que aparece no lugar do custo e do resultado que não se sabe */
export const NO_COST = '-'

/** Nada do custo é conhecido: há venda sem custo e nenhum custo gravado */
export const costUnknown = (cost?: number, unknownCostValue?: number) =>
  (unknownCostValue ?? 0) > 0 && !cost

/** O custo ou o resultado; o traço quando o custo não é conhecido */
export const costFigure = (value: number | undefined, unknown: boolean) =>
  unknown ? NO_COST : formatCurrencyToBrl(value ?? 0)

/**
 * A frase do aviso, para a planilha. Na tela (`UnknownCostAlert`) e no PDF
 * ela vai escrita no próprio componente, para entrar na biblioteca de idiomas
 */
export const unknownCostNote = (value: number) =>
  `${formatCurrencyToBrl(value)} das vendas do período estão sem custo conhecido e entram no resultado como se não tivessem custo.`
