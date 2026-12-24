'use client'

// A lista de Separar materiais: uma caixa por produto e a barra que passa os
// marcados. Vem inteira, sem páginas, para dar para marcar tudo de uma vez.

// React
import { memo, useCallback, useMemo, useState } from 'react'

// UI
import {
  Table,
  TableRow,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { EmptyState } from '@/components/ui/empty-state'
import { Card, CardContent } from '@/components/ui/card'

// Components
import { InfoHint } from '@/components/common/InfoHint'
import { TableFiltersHeader } from '@/components/common/TableHeader'
import { ListDataTotalEmpty } from '@/components/common/TableEmptyState'
import { TableSkeletonRows } from '@/components/common/TableSkeleton'
import { SeparateDialog } from './SeparateDialog'
import { SeparateFilter, filterProducts } from './SeparateFilter'

// Types
import type { SearchParamsType } from '@/types/coreTypes'
import type { SeparateProduct } from '../types'

// Hooks / Utils / Consts
import { useMoney } from '@/hooks/useMoney'
import { cn } from '@/lib/utils'
import { materialUnitSymbol } from '@/consts/materials'
import { BLOCK_LABEL } from '../reasons'

// Icons
import { IconBoxSeam } from '@tabler/icons-react'

// Quantas linhas aparecem de cada vez. Com milhares de uma vez, marcar uma
// caixa demora. A marcação do cabeçalho vale para a lista toda
const ROWS = 200

type Mark = (ids: string[], checked: boolean) => void

interface RowProps {
  product: SeparateProduct
  separated: boolean
  checked: boolean
  price: string
  onMark: Mark
}

// Memorizada: marcar um produto não desenha a lista inteira de novo
const SeparateRow = memo(function SeparateRow({
  product,
  separated,
  checked,
  price,
  onMark,
}: RowProps) {
  const { block, material, openQuotations } = product
  const checkboxId = `separar-${product.id}`

  return (
    <TableRow data-state={checked ? 'selected' : undefined}>
      <TableCell className="w-10">
        <Checkbox
          id={checkboxId}
          aria-label={
            block
              ? `${product.name}: ${BLOCK_LABEL[block]}`
              : `Marcar ${product.name}`
          }
          checked={checked}
          disabled={!!block}
          onCheckedChange={(value) => onMark([product.id], value === true)}
        />
      </TableCell>
      <TableCell>
        {/* O nome também marca: o alvo é maior que a caixa */}
        <label
          htmlFor={checkboxId}
          className={cn('block', block ? 'text-gray' : 'cursor-pointer')}
        >
          <span className="font-medium">{product.name}</span>
          {block && (
            <Badge variant="neutralLight" className="ml-2 align-middle">
              {BLOCK_LABEL[block]}
            </Badge>
          )}
          {material && !separated && (
            <Badge variant="blueLight" className="ml-2 align-middle">
              Já em Materiais
            </Badge>
          )}
          <span className="block text-gray">
            {separated && material
              ? `${material.code} em Materiais`
              : product.code || 'Sem código'}
            {openQuotations > 0 && !block && (
              <span className="text-warning-700">
                {openQuotations === 1
                  ? ' · em 1 orçamento aberto'
                  : ` · em ${openQuotations} orçamentos abertos`}
              </span>
            )}
          </span>
        </label>
      </TableCell>
      <TableCell className="text-gray-600">{product.category}</TableCell>
      <TableCell>
        <Badge variant="neutralLight">{product.sector}</Badge>
      </TableCell>
      <TableCell className="text-gray-600">
        {materialUnitSymbol(product.unit)}
      </TableCell>
      <TableCell numeric>{price}</TableCell>
    </TableRow>
  )
})

interface Props extends SearchParamsType {
  separated: boolean
  products: SeparateProduct[]
  /** Os das duas abas, para as opções do filtro */
  everyProduct: SeparateProduct[]
  /** Quantos existem; a lista traz os primeiros milhares */
  total: number
  isLoading: boolean
  /** O motivo de a lista não ter carregado */
  failure?: string
  onRetry: () => void
}

export function SeparateTable({
  searchParams,
  separated,
  products,
  everyProduct,
  total,
  isLoading,
  failure,
  onRetry,
}: Props) {
  const money = useMoney()
  const [marked, setMarked] = useState<ReadonlySet<string>>(new Set())
  const [confirming, setConfirming] = useState<SeparateProduct[]>([])
  const [dialogOpen, setDialogOpen] = useState(false)
  const [rows, setRows] = useState(ROWS)

  const mark = useCallback<Mark>(
    (ids, checked) =>
      setMarked((current) => {
        const next = new Set(current)
        ids.forEach((id) => (checked ? next.add(id) : next.delete(id)))
        return next
      }),
    [],
  )

  const visible = useMemo(
    () => filterProducts(products, searchParams),
    [products, searchParams],
  )
  const markable = visible.filter((product) => !product.block)
  const markedHere = markable.filter((product) => marked.has(product.id)).length
  // A marcação continua ao trocar o filtro, para juntar vários grupos. O que
  // já saiu da lista não conta
  const selected = products.filter(
    (product) => !product.block && marked.has(product.id),
  )
  const outside = selected.length - markedHere

  if (failure) {
    return (
      <Card>
        <EmptyState
          iconType="error"
          title="Não foi possível carregar os produtos"
          description={failure}
          action={
            <Button type="button" variant="neutralOutline" onClick={onRetry}>
              Tentar de novo
            </Button>
          }
        />
      </Card>
    )
  }

  if (!isLoading && !products.length) {
    return (
      <Card>
        <ListDataTotalEmpty
          icon={IconBoxSeam}
          title={separated ? 'Nenhum produto separado' : 'Nenhum produto ativo'}
          description={
            separated
              ? 'O que você passar para Materiais aparece aqui, e dá para voltar atrás'
              : 'Os produtos ativos da empresa aparecem aqui'
          }
        />
      </Card>
    )
  }

  return (
    <>
      <Card>
        <TableFiltersHeader searchParams={searchParams || {}} narrowSearch>
          <SeparateFilter searchParams={searchParams} products={everyProduct} />
        </TableFiltersHeader>
        <CardContent>
          {!isLoading && !visible.length && (
            <p className="py-10 text-center text-sm text-gray">
              Nenhum produto com esses filtros.
            </p>
          )}
          <Table
            className={cn(
              'min-w-[760px]',
              !isLoading && !visible.length && 'hidden',
            )}
          >
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="w-10">
                  <Checkbox
                    aria-label="Marcar todos os produtos da lista"
                    checked={
                      markedHere > 0 && markedHere === markable.length
                        ? true
                        : markedHere > 0
                          ? 'indeterminate'
                          : false
                    }
                    disabled={!markable.length}
                    onCheckedChange={(value) =>
                      mark(
                        markable.map((product) => product.id),
                        value === true,
                      )
                    }
                  />
                </TableHead>
                <TableHead>
                  <span className="inline-flex items-center gap-1">
                    Produto
                    {!separated && (
                      <InfoHint title="Quem não pode ser marcado">
                        <p>
                          Um material tem uma unidade e um preço. O produto com
                          composição, com variações ou com mais de uma unidade
                          de venda perderia dados ao virar material, então fica
                          em Produtos.
                        </p>
                      </InfoHint>
                    )}
                  </span>
                </TableHead>
                <TableHead>Grupo</TableHead>
                <TableHead>Setor</TableHead>
                <TableHead>Unidade</TableHead>
                <TableHead numeric>Preço de venda</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableSkeletonRows cols={6} />
              ) : (
                visible
                  .slice(0, rows)
                  .map((product) => (
                    <SeparateRow
                      key={product.id}
                      product={product}
                      separated={separated}
                      checked={!product.block && marked.has(product.id)}
                      price={money(product.price)}
                      onMark={mark}
                    />
                  ))
              )}
            </TableBody>
          </Table>
          {visible.length > rows && (
            <div className="flex flex-wrap items-center gap-3 px-6 py-3 text-sm text-gray">
              <Button
                type="button"
                variant="neutralOutline"
                onClick={() => setRows((current) => current + ROWS)}
              >
                Mostrar mais
              </Button>
              <span>
                {rows} de {visible.length} produtos
              </span>
            </div>
          )}
          {total > products.length && (
            <p className="px-6 py-3 text-sm text-gray">
              Aqui estão os primeiros {products.length} de {total}. Os outros
              aparecem quando estes saírem da lista.
            </p>
          )}
        </CardContent>
      </Card>

      {selected.length > 0 && (
        <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-lg max-sm:-bottom-20">
          <p className="text-sm text-gray-700">
            <span className="font-semibold">
              {selected.length === 1
                ? '1 produto marcado'
                : `${selected.length} produtos marcados`}
            </span>
            {outside > 0 && ` · ${outside} fora do filtro`}
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="neutralOutline"
              onClick={() => setMarked(new Set())}
            >
              Limpar
            </Button>
            <Button
              type="button"
              onClick={() => {
                setConfirming(selected)
                setDialogOpen(true)
              }}
            >
              {separated ? 'Voltar para Produtos' : 'Passar para Materiais'}
            </Button>
          </div>
        </div>
      )}

      <SeparateDialog
        separated={separated}
        products={confirming}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onDone={() => setMarked(new Set())}
      />
    </>
  )
}
