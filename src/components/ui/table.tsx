'use client'

import * as React from 'react'

import { cn } from '@/lib/utils'

// Quantas colunas a tabela tem, medido no cabeçalho depois de montar. Linhas
// de grupo usam isso para ocupar a largura toda sem que a tela
// informe um colSpan (que costumava ficar errado quando colunas eram
// condicionais).
const TableColumnsContext = React.createContext<number>(1)

function useColumnCount(tableRef: React.RefObject<HTMLTableElement>) {
  const [count, setCount] = React.useState(1)

  React.useLayoutEffect(() => {
    const table = tableRef.current
    if (!table) return
    const measure = () => {
      // Cabeçalho quando existe; senão, a linha de dado mais larga. Linhas que
      // ocupam a tabela toda (grupo, estado) não entram na conta.
      const rows = table.tHead?.rows.length
        ? [table.tHead.rows[0]]
        : Array.from(table.rows).filter(
            (row) => row.dataset.spanAll === undefined,
          )
      const total = rows.reduce(
        (max, row) =>
          Math.max(
            max,
            Array.from(row.cells).reduce((sum, cell) => sum + cell.colSpan, 0),
          ),
        0,
      )
      if (!total) return
      setCount((prev) => (prev === total ? prev : total))
    }
    measure()
    const observer = new MutationObserver(measure)
    observer.observe(table, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [tableRef])

  return count
}

const Table = React.forwardRef<
  HTMLTableElement,
  React.HTMLAttributes<HTMLTableElement>
>(({ className, ...props }, ref) => {
  const innerRef = React.useRef<HTMLTableElement>(null)
  React.useImperativeHandle(ref, () => innerRef.current as HTMLTableElement)
  const columns = useColumnCount(innerRef)

  return (
    <TableColumnsContext.Provider value={columns}>
      <div className="relative w-full overflow-auto">
        <table
          ref={innerRef}
          className={cn('w-full caption-bottom tabular-nums', className)}
          {...props}
        />
      </div>
    </TableColumnsContext.Provider>
  )
})
Table.displayName = 'Table'

const TableHeader = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <thead
    ref={ref}
    className={cn(
      // Cabeçalho do DataGrid do Fluent: mesma superfície, só o contorno
      // embaixo. O `!` vence o bg-gray-50 que cada tela ainda passa na linha
      '[&_tr]:border-b [&_tr]:!bg-transparent',
      className,
    )}
    {...props}
  />
))
TableHeader.displayName = 'TableHeader'

const TableBody = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tbody
    ref={ref}
    className={cn('[&_tr:last-child]:border-0', className)}
    {...props}
  />
))
TableBody.displayName = 'TableBody'

const TableFooter = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tfoot
    ref={ref}
    className={cn(
      'border-t bg-gray-100/50 font-medium [&>tr]:last:border-b-0',
      className,
    )}
    {...props}
  />
))
TableFooter.displayName = 'TableFooter'

const TableRow = React.forwardRef<
  HTMLTableRowElement,
  React.HTMLAttributes<HTMLTableRowElement>
>(({ className, ...props }, ref) => (
  <tr
    ref={ref}
    className={cn(
      // Linha do DataGrid do Fluent 2: contorno Stroke2, hover Background1Hover
      'border-b border-gray-200 transition-colors hover:bg-fill-hover data-[state=selected]:bg-fill-selected',
      className,
    )}
    {...props}
  />
))
TableRow.displayName = 'TableRow'

type NumericProps = {
  /** Coluna de valor, quantidade ou percentual: alinha à direita. */
  numeric?: boolean
}

const TableHead = React.forwardRef<
  HTMLTableCellElement,
  React.ThHTMLAttributes<HTMLTableCellElement> & NumericProps
>(({ className, numeric, ...props }, ref) => (
  <th
    ref={ref}
    className={cn(
      // Respiro do DataGrid (26/11/2026): 48 px de cabeçalho e 16 px
      // entre colunas; a primeira e a última com 24 px, alinhadas ao
      // conteúdo do cartão
      'type-table-header h-12 px-4 first:pl-6 last:pr-6 text-left align-middle [&:has([role=checkbox])]:pr-0',
      numeric && 'text-right',
      className,
    )}
    {...props}
  />
))
TableHead.displayName = 'TableHead'

const TableCell = React.forwardRef<
  HTMLTableCellElement,
  React.TdHTMLAttributes<HTMLTableCellElement> & NumericProps
>(({ className, numeric, ...props }, ref) => {
  // Um pl-*/pr-* passado pela tela vence o recuo da primeira e da última
  // coluna: o `first:`/`last:` pesa mais no CSS e engolia o recuo das linhas
  // filhas dos accordions (30/11/2026)
  const ownLeft = /(^|\s)pl-/.test(className ?? '')
  const ownRight = /(^|\s)pr-/.test(className ?? '')
  return (
    <td
      ref={ref}
      className={cn(
        'type-body py-4 px-4 align-middle [&:has([role=checkbox])]:pr-0',
        !ownLeft && 'first:pl-6',
        !ownRight && 'last:pr-6',
        numeric && 'text-right',
        className,
      )}
      {...props}
    />
  )
})
TableCell.displayName = 'TableCell'

// Linha que separa grupos (setor, mês, categoria). Ocupa todas as colunas.
const TableGroupRow = React.forwardRef<
  HTMLTableRowElement,
  React.HTMLAttributes<HTMLTableRowElement> & {
    cellClassName?: string
  }
>(({ className, cellClassName, children, ...props }, ref) => {
  const columns = React.useContext(TableColumnsContext)
  return (
    <tr
      ref={ref}
      data-span-all=""
      className={cn('border-b border-gray-100 bg-gray-50', className)}
      {...props}
    >
      <th
        scope="colgroup"
        colSpan={columns}
        className={cn('type-eyebrow px-6 py-2 text-left', cellClassName)}
      >
        {children}
      </th>
    </tr>
  )
})
TableGroupRow.displayName = 'TableGroupRow'

const TableCaption = React.forwardRef<
  HTMLTableCaptionElement,
  React.HTMLAttributes<HTMLTableCaptionElement>
>(({ className, ...props }, ref) => (
  <caption
    ref={ref}
    className={cn('type-secondary mt-4', className)}
    {...props}
  />
))
TableCaption.displayName = 'TableCaption'

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableGroupRow,
  TableCaption,
}
