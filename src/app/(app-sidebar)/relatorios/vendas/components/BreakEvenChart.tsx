'use client'

// O gráfico do ponto de equilíbrio da empresa (PR-5), como o da primeira
// versão do Atrupe (Maicol, 28/11/2026): duas barras, despesa e receita do
// período. O desenho é o de `BreakEvenBars`, que o Resultado por setor usa
// embaixo do cartão "Geral" (01/01/2027).
//
// Guardado: saiu do relatório de vendas em 28/11/2026 (lá fica a receita dia
// a dia) e espera um dashboard, onde o gráfico menor cabe melhor.

// Components
import { BreakEvenBars } from '@/components/common/charts/BreakEvenBars'

// Types
import type { SalesBreakEven } from '../types'

export function BreakEvenChart({ data }: { data: SalesBreakEven }) {
  // A despesa fixa do período: o custo do mês, pelos meses ou pelos dias
  const fixed = Math.round(
    data.fixedCost * (data.months ?? Math.max(data.days, 1) / 30),
  )
  // A variável acompanha a venda: o que sai de cada real vendido
  const variable = Math.round((data.sold * data.chargesPercent) / 100)

  return (
    <BreakEvenBars
      title="Despesa e receita do período"
      fixed={fixed}
      variables={[{ label: 'Despesa variável', value: variable }]}
      revenue={data.sold}
    >
      A despesa fixa é o custo do mês. A variável cresce com a venda:
      tributação, comissão e custo financeiro.
    </BreakEvenBars>
  )
}
