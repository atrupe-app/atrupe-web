'use client'

// UI
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'

// Components
import { FilteredDataEmpty } from '@/components/common/TableEmptyState'

// Types
import type { SearchParamsType } from '@/types/coreTypes'
import type { ProductSold } from '../types'

// Utils
import { formatCurrencyToBrl } from '@/lib/utils'
import { formatQuantity, formatUnit } from '../utils'
import { useProductsSold } from '../useProductsSold'
import { costFigure, costUnknown } from '../../unknown-cost'

export function ProductsTable({ searchParams }: SearchParamsType) {
  const { data, isLoading } = useProductsSold(searchParams)

  const products = data?.products ?? []
  const totalValue = data?.totalValue ?? 0
  // Com a base de custos (PRO em diante) e a permissão do resultado da
  // venda, a API manda o custo gravado e o que sobra (01/01/2027)
  const withCost = data?.totalCost !== undefined
  // Sem nenhum custo conhecido, o custo e o resultado ficam com `-`, e não
  // com R$ 0,00 e 100% da venda (02/01/2027)
  const resultClass = (result?: number, noCost = false) =>
    noCost
      ? 'text-gray'
      : (result ?? 0) < 0
        ? 'text-error-700'
        : 'text-success-700'
  // Quanto da venda do produto está sem custo conhecido
  const unknownOf = (product: ProductSold) =>
    withCost ? (product.unknownCostValue ?? 0) : 0
  const noCostOf = (product: ProductSold) =>
    costUnknown(product.cost, unknownOf(product))
  const totalNoCost = costUnknown(data?.totalCost, data?.totalUnknownCostValue)

  return (
    <Card>
      <CardHeader className="flex-row items-center gap-2 space-y-0">
        <span className="font-medium">Produtos vendidos</span>
        <Badge variant="neutralLight" className="font-medium">
          {products.length}
        </Badge>
      </CardHeader>
      <CardContent className="p-0">
        {isLoading ? (
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead>Produto</TableHead>
                <TableHead className="text-right">Qtd. vendida</TableHead>
                <TableHead>Un. comercial</TableHead>
                <TableHead className="text-right">Valor total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array(6)
                .fill(0)
                .map((_, i) => (
                  <TableRow key={i}>
                    <TableCell>
                      <Skeleton className="h-4 w-48" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-16 ml-auto" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-10" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-24 ml-auto" />
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        ) : products.length ? (
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead>Produto</TableHead>
                <TableHead className="text-right">Qtd. vendida</TableHead>
                <TableHead>Un. comercial</TableHead>
                <TableHead className="text-right">Valor total</TableHead>
                {withCost && (
                  <>
                    <TableHead className="text-right">Custo</TableHead>
                    <TableHead className="text-right">Resultado</TableHead>
                  </>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((product) => (
                <TableRow
                  key={`${product.productId ?? product.name}-${product.unit}`}
                >
                  <TableCell className="font-medium">
                    {product.name}
                    {product.type && product.type !== 'Produto' && (
                      <span className="ml-2 text-xs font-normal text-gray">
                        {product.type}
                      </span>
                    )}
                    {unknownOf(product) > 0 && (
                      <span className="block text-xs font-normal text-warning-700">
                        {noCostOf(product)
                          ? 'Sem custo conhecido'
                          : `${formatCurrencyToBrl(unknownOf(product))} das vendas sem custo conhecido`}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-right text-gray-600 text-nowrap">
                    {formatQuantity(product.quantity)}
                  </TableCell>
                  <TableCell className="text-gray-600">
                    {formatUnit(product.unit)}
                  </TableCell>
                  <TableCell
                    className={`text-right text-nowrap ${
                      withCost ? 'text-gray-900' : 'text-success-700'
                    }`}
                  >
                    {formatCurrencyToBrl(product.value)}
                  </TableCell>
                  {withCost && (
                    <>
                      <TableCell className="text-right text-gray-600 text-nowrap">
                        {costFigure(product.cost, noCostOf(product))}
                      </TableCell>
                      <TableCell
                        className={`text-right text-nowrap ${resultClass(product.result, noCostOf(product))}`}
                      >
                        {costFigure(product.result, noCostOf(product))}
                      </TableCell>
                    </>
                  )}
                </TableRow>
              ))}
              <TableRow className="bg-gray-50 border-t border-gray-200">
                <TableCell colSpan={3} className="font-semibold">
                  Total dos produtos no período
                </TableCell>
                <TableCell className="text-right font-semibold text-nowrap">
                  {formatCurrencyToBrl(totalValue)}
                </TableCell>
                {withCost && (
                  <>
                    <TableCell className="text-right font-semibold text-nowrap">
                      {costFigure(data?.totalCost, totalNoCost)}
                    </TableCell>
                    <TableCell
                      className={`text-right font-semibold text-nowrap ${resultClass(data?.totalResult, totalNoCost)}`}
                    >
                      {costFigure(data?.totalResult, totalNoCost)}
                    </TableCell>
                  </>
                )}
              </TableRow>
            </TableBody>
          </Table>
        ) : (
          <div className="p-6">
            <FilteredDataEmpty
              title="Nenhum produto vendido"
              description="Não encontramos produtos vendidos no período selecionado."
            />
          </div>
        )}
      </CardContent>
    </Card>
  )
}
