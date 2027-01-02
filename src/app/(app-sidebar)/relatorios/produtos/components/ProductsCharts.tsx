'use client'

// Os gráficos do início do relatório de produtos (Maicol, 01/01/2027), nos
// modelos que o sistema já usa: o ranking do relatório de vendas, a rosca de
// composição e, com o custo das vendas (base de custos no plano e permissão
// do resultado da venda), a barra de composição com custo e resultado.

// UI
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

// Components
import { CompositionBar } from '@/components/common/charts/CompositionBar'
import { CompositionDonut } from '@/components/common/charts/CompositionDonut'
import { TopProductsChart } from '../../vendas/components/TopProductsChart'
import { UnknownCostAlert } from '../../UnknownCostAlert'

// Types
import type { SearchParamsType } from '@/types/coreTypes'

// Hooks / Store / Consts
import { formatCurrencyToBrl } from '@/lib/utils'
import { useProductsSold } from '../useProductsSold'
import { costFigure, costUnknown } from '../../unknown-cost'

// Na rosca, os maiores produtos; o resto vai junto
const BIGGEST = 5

export function ProductsCharts({ searchParams }: SearchParamsType) {
  const { data } = useProductsSold(searchParams)
  const products = data?.products ?? []
  if (!products.length) return null

  // A lista já vem do maior valor para o menor
  const others = products
    .slice(BIGGEST)
    .reduce((sum, product) => sum + product.value, 0)
  const shareParts = [
    ...products
      .slice(0, BIGGEST)
      .map((product) => ({ name: product.name, value: product.value })),
    ...(others > 0 ? [{ name: 'Outros produtos', value: others }] : []),
  ]

  const totalValue = data?.totalValue ?? 0
  const totalCost = data?.totalCost
  const totalResult = data?.totalResult ?? 0
  const withCost = totalCost !== undefined && totalValue > 0
  const costPercent = withCost ? (totalCost / totalValue) * 100 : 0
  // Sem nenhum custo conhecido (02/01/2027), o custo e o resultado ficam com
  // `-`, e a barra não aparece: ela mostraria 100% de resultado
  const noCost = costUnknown(totalCost, data?.totalUnknownCostValue)

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {/* Quanto das vendas do período está sem custo conhecido: o aviso
          ocupa a linha inteira, acima dos gráficos */}
      {withCost && (
        <UnknownCostAlert
          value={data?.totalUnknownCostValue}
          className="lg:col-span-2"
        />
      )}
      <TopProductsChart searchParams={searchParams} />

      <Card>
        <CardHeader>
          <CardTitle>Participação nas vendas</CardTitle>
        </CardHeader>
        <CardContent className="px-6 pb-6">
          <CompositionDonut parts={shareParts} />
        </CardContent>
      </Card>

      {withCost && (
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Custo e resultado das vendas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 px-6 pb-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="flex flex-col">
                <span className="type-kpi-label">Vendas</span>
                <span className="type-kpi-value">
                  {formatCurrencyToBrl(totalValue)}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="type-kpi-label">Custo</span>
                <span className="type-kpi-value">
                  {costFigure(totalCost, noCost)}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="type-kpi-label">Resultado</span>
                <span
                  className={`type-kpi-value ${
                    noCost
                      ? 'text-gray'
                      : totalResult < 0
                        ? 'text-error-700'
                        : 'text-success-700'
                  }`}
                >
                  {costFigure(totalResult, noCost)}
                </span>
              </div>
            </div>
            {/* Custo acima das vendas: a barra inteira é custo */}
            {!noCost && (
              <CompositionBar
                parts={[
                  {
                    label: 'Custo',
                    percent: Math.min(100, costPercent),
                    color: 'bg-warning-500',
                  },
                  {
                    label: 'Resultado',
                    percent: Math.max(0, 100 - costPercent),
                    color: 'bg-success-500',
                  },
                ]}
              />
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
