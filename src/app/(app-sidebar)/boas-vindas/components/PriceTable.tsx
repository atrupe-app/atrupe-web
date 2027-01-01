'use client'

// As linhas de preço: o produto, como ele é vendido e o preço. No celular,
// cada produto ocupa duas linhas.

import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

const ROW =
  'grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_1.75rem] items-center gap-x-3 gap-y-2 px-3 lg:grid-cols-[minmax(0,1fr)_9rem_8.5rem_1.75rem]'

/** Os nomes das colunas, só na tela larga. */
export function PriceHead() {
  return (
    <div
      aria-hidden="true"
      className={cn(
        ROW,
        'border-b border-gray-200 bg-gray-100 py-2 text-xs font-semibold text-gray-700 max-lg:hidden',
      )}
    >
      <span>Produto</span>
      <span>Vendido por</span>
      <span className="text-right">Preço</span>
      <span />
    </div>
  )
}

export function PriceLine({
  product,
  soldBy,
  price,
  action,
}: {
  product: ReactNode
  soldBy: ReactNode
  price: ReactNode
  // Tirar a linha
  action?: ReactNode
}) {
  return (
    <li className={cn(ROW, 'py-1.5 max-lg:py-3')}>
      <div
        className={cn(
          'min-w-0 max-lg:order-1',
          action ? 'max-lg:col-span-2' : 'max-lg:col-span-3',
        )}
      >
        {product}
      </div>
      <div className="max-lg:order-3">{soldBy}</div>
      <div className="max-lg:order-4">{price}</div>
      {action && <div className="max-lg:order-2">{action}</div>}
    </li>
  )
}

/** O campo do preço, com o valor à direita. */
export const PRICE_FIELD = '[&_input]:text-right [&_input]:tabular-nums'
