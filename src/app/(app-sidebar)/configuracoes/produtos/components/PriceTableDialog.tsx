'use client'

// Tabelar por quantidade (Maicol, 15/12/2026). O preço por quantidade é um
// recurso para quem precisa: sai do meio do cadastro e fica atrás de um
// botão, que aparece depois que o produto existe e tem preço. Aqui a tabela
// inteira cabe numa tela só, como numa planilha: as variações nas linhas, as
// quantidades nas colunas e o preço em cada célula. Por baixo é o mesmo dado
// de antes (o preço da variação e as faixas de quantidade, FQ-1 a FQ-4).
//
// - A célula em branco vale o preço da quantidade anterior.
// - O produto que ainda não foi tabelado já abre com as quantidades do
//   último produto tabelado, para a empresa não redigitar a mesma escada.
// - A quantidade mínima aparece aqui e no cadastro: é a mesma informação.
// - Na gráfica (impressão em folha), a variação sem nenhum preço não fica à
//   venda.
// - No PRO, com a composição montada (18/12/2026): embaixo de cada preço
//   aparecem o custo, o preço sugerido e a margem daquela variação naquela
//   quantidade, e um botão preenche os preços em branco com o sugerido. É a
//   tabela para acertar os valores da gráfica rápida.

import { useEffect, useMemo, useState } from 'react'

// UI
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogBody,
  DialogTitle,
  DialogFooter,
  DialogHeader,
  DialogContent,
  DialogDescription,
} from '@/components/ui/dialog'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ActionButton } from '@/components/common/ActionButton'

// Types
import type { UnitKind } from '../[id]/composicao/assembly'
import { unitSymbol } from '../[id]/composicao/assembly'

// Actions
import {
  getPriceGrid,
  getPriceTable,
  savePriceTable,
  type PriceGridCell,
  type PriceTable,
} from '@/actions/product-variations'

// Libs
import { formatCurrencyToBrl } from '@/lib/utils'

// Third-party
import { toast } from 'sonner'
import { useQuery, useQueryClient } from '@tanstack/react-query'

// Icons
import { IconPlus, IconWand, IconX } from '@tabler/icons-react'

export const PRICE_TABLE_QUERY_KEY = 'price-table'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  productId: string
  productName: string
  // O preço de venda como está no cadastro agora, em centavos por unidade
  // de venda (pode ainda não estar salvo)
  basePriceCents: number
  // A quantidade mínima como está no cadastro agora. Sem ela (a tabela aberta
  // pela composição, no PRO), vale a que está gravada
  minQuantity?: number | null
  // Depois de gravar: o cadastro acompanha a quantidade mínima
  onSaved?: (minQuantity: number | null) => void
  // Só estas variações (20/12/2026): o preço por quantidade de um papel da
  // tabela da gráfica. As outras linhas do produto ficam como estão
  onlyVariationIds?: string[]
}

// Uma coluna: a quantidade "a partir de". A chave não muda quando a
// quantidade é editada, para as células continuarem na coluna
type Column = { key: string; from: string }

const rowKey = (variationId: string | null) => variationId ?? 'produto'

// O preço vai em centavos e aceita fração de centavo (18/12/2026): o cartão
// de visita sai a R$ 0,105. Na tela, duas casas quando o valor é redondo e
// até quatro quando tem fração; o total do pedido é que se arredonda
const toText = (cents: number | null | undefined) => {
  if (cents === null || cents === undefined) return ''
  const reais = cents / 100
  const whole = Math.abs(cents - Math.round(cents)) < 1e-6
  const text = whole
    ? reais.toFixed(2)
    : reais.toFixed(4).replace(/0{1,2}$/, '')
  return text.replace('.', ',')
}

// "1,50", "1.50", "0,105" ou "1.234,50": centavos, com até duas casas de
// fração de centavo; em branco, nulo; inválido, NaN
const toCents = (text: string): number | null => {
  const clean = text.trim()
  if (!clean) return null
  const normal = clean.includes(',')
    ? clean.replace(/\./g, '').replace(',', '.')
    : clean
  const value = Number(normal)
  return Number.isFinite(value) && value >= 0
    ? Math.round(value * 10000) / 100
    : NaN
}

const toQuantity = (text: string) => {
  const value = Number(text.trim().replace(',', '.'))
  return Number.isInteger(value) && value >= 1 ? value : NaN
}

// A referência embaixo do preço: custo, sugerido e a margem do preço digitado
function CostLine({
  cell,
  priceCents,
  showTotal = false,
}: {
  cell?: PriceGridCell
  priceCents: number | null
  // Na coluna de quantidade: quanto dá o pedido inteiro por aquele preço
  showTotal?: boolean
}) {
  if (!cell) return null
  const margin =
    priceCents && priceCents > 0
      ? Math.round(((priceCents - cell.unitCost) / priceCents) * 1000) / 10
      : null
  // Sem rótulo em cada célula (Maicol, 18/12/2026): a cor e a ordem dizem o
  // que é, e a legenda fica uma vez só, em cima da tabela
  return (
    <span className="mt-1 block whitespace-nowrap text-xs leading-4">
      <span className={LEGEND.cost.color} title={LEGEND.cost.label}>
        {formatCurrencyToBrl(cell.unitCost)}
      </span>
      <span className="text-gray-400"> · </span>
      <span className={LEGEND.suggested.color} title={LEGEND.suggested.label}>
        {formatCurrencyToBrl(cell.suggestedUnitPrice)}
      </span>
      {margin !== null && (
        <span className="block">
          <span
            className={margin < 0 ? 'text-error-700' : LEGEND.margin.color}
            title={LEGEND.margin.label}
          >
            {String(margin).replace('.', ',')}%
          </span>
          {showTotal && priceCents ? (
            <>
              <span className="text-gray-400"> · </span>
              <span className={LEGEND.order.color} title={LEGEND.order.label}>
                {formatCurrencyToBrl(Math.round(priceCents * cell.from))}
              </span>
            </>
          ) : null}
        </span>
      )}
    </span>
  )
}

// A legenda dos números embaixo de cada preço, na ordem em que aparecem
const LEGEND = {
  cost: { label: 'Custo', color: 'text-gray-500', dot: 'bg-gray-400' },
  suggested: {
    label: 'Preço sugerido',
    color: 'text-blue-700',
    dot: 'bg-blue-600',
  },
  margin: { label: 'Margem', color: 'text-success-700', dot: 'bg-success-600' },
  order: {
    label: 'Valor do pedido',
    color: 'font-medium text-gray-900',
    dot: 'bg-gray-900',
  },
} as const

function GridLegend() {
  return (
    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-700">
      <span className="text-gray">Embaixo de cada preço:</span>
      {Object.values(LEGEND).map((item) => (
        <span key={item.label} className="inline-flex items-center gap-1.5">
          <span
            aria-hidden
            className={`inline-block size-2 rounded-full ${item.dot}`}
          />
          {item.label}
        </span>
      ))}
    </p>
  )
}

let nextColumn = 0
const newColumn = (from: number | string): Column => ({
  key: `c${nextColumn++}`,
  from: String(from),
})

export function PriceTableDialog({
  open,
  onOpenChange,
  productId,
  productName,
  basePriceCents,
  minQuantity,
  onSaved,
  onlyVariationIds,
}: Props) {
  const queryClient = useQueryClient()
  const { data: res, isLoading } = useQuery({
    enabled: open,
    queryKey: [PRICE_TABLE_QUERY_KEY, productId],
    queryFn: () => getPriceTable({ productId }),
  })
  const full: PriceTable | null = res?.success ? res.data : null
  const only = onlyVariationIds ? onlyVariationIds.join(',') : null
  // Com o recorte, a tabela mostra só as linhas pedidas. Sem quantidades
  // ainda, sugere as que o produto já usa nas outras linhas
  const table: PriceTable | null = useMemo(() => {
    if (!full || !onlyVariationIds) return full
    const rows = full.rows.filter(
      (row) => !!row.variationId && onlyVariationIds.includes(row.variationId),
    )
    const others = Array.from(
      new Set(full.rows.flatMap((row) => row.tiers.map((tier) => tier.from))),
    ).sort((a, b) => a - b)
    return {
      ...full,
      rows,
      suggestedQuantities: others.length ? others : full.suggestedQuantities,
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [full, only])
  const loadError = res && !res.success ? res.message : null

  const [columns, setColumns] = useState<Column[]>([])
  // O preço de cada célula, como texto: `${linha}|${coluna}`
  const [cells, setCells] = useState<Record<string, string>>({})
  // O preço da variação (a primeira coluna)
  const [base, setBase] = useState<Record<string, string>>({})
  const [minimum, setMinimum] = useState('')
  const [suggested, setSuggested] = useState(false)
  const [saving, setSaving] = useState(false)

  // Abre com o que está gravado; sem tabela, com as quantidades sugeridas
  useEffect(() => {
    if (!open || !table) return
    const froms = Array.from(
      new Set(table.rows.flatMap((row) => row.tiers.map((tier) => tier.from))),
    ).sort((a, b) => a - b)
    const useSuggestion = !froms.length && table.suggestedQuantities.length > 0
    const next = (useSuggestion ? table.suggestedQuantities : froms).map(
      (from) => newColumn(from),
    )
    const nextCells: Record<string, string> = {}
    const nextBase: Record<string, string> = {}
    for (const row of table.rows) {
      const key = rowKey(row.variationId)
      nextBase[key] = toText(row.unitPrice)
      for (const tier of row.tiers) {
        const column = next.find((item) => Number(item.from) === tier.from)
        if (column) nextCells[`${key}|${column.key}`] = toText(tier.unitPrice)
      }
    }
    setColumns(next)
    setCells(nextCells)
    setBase(nextBase)
    setSuggested(useSuggestion)
    const startMinimum =
      minQuantity === undefined ? table.minQuantity : minQuantity
    setMinimum(
      startMinimum && startMinimum > 0
        ? String(startMinimum).replace('.', ',')
        : '',
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, table])

  const unit = unitSymbol[(table?.unitKind as UnitKind) || 'UNITY'] || 'un'
  const rows = table?.rows || []

  // A grade de custos: a quantidade mínima (ou 1) vale para o preço de venda
  // da variação, e cada coluna, para a quantidade dela
  const baseQuantity = (() => {
    const value = Number(minimum.trim().replace(',', '.'))
    return Number.isFinite(value) && value > 0 ? value : 1
  })()
  const gridQuantities = Array.from(
    new Set([
      baseQuantity,
      ...columns
        .map((column) => toQuantity(column.from))
        .filter((value) => !Number.isNaN(value)),
    ]),
  ).sort((a, b) => a - b)
  const { data: grid } = useQuery({
    enabled: open && !!table,
    queryKey: ['price-grid', productId, gridQuantities.join(',')],
    queryFn: () => getPriceGrid({ productId, quantities: gridQuantities }),
    placeholderData: (previous) => previous,
  })
  const gridCell = (variationId: string | null, from: number) =>
    grid?.available
      ? grid.rows
          .find((row) => row.variationId === variationId)
          ?.cells.find((cell) => cell.from === from)
      : undefined

  // Preenche só o que está em branco: o que a pessoa já acertou fica. O
  // sugerido entra com a fração de centavo dele
  const fillSuggested = () => {
    if (!grid?.available) return
    const suggestedText = (cell?: PriceGridCell) =>
      cell && cell.suggestedUnitPrice > 0
        ? toText(Math.round(cell.suggestedUnitPrice * 100) / 100)
        : ''
    const nextBase = { ...base }
    const nextCells = { ...cells }
    let filled = 0
    for (const row of rows) {
      const key = rowKey(row.variationId)
      if (row.variationId && !(nextBase[key] || '').trim()) {
        const text = suggestedText(gridCell(row.variationId, baseQuantity))
        if (text) {
          nextBase[key] = text
          filled += 1
        }
      }
      for (const column of columns) {
        const id = `${key}|${column.key}`
        if ((nextCells[id] || '').trim()) continue
        const text = suggestedText(
          gridCell(row.variationId, toQuantity(column.from)),
        )
        if (text) {
          nextCells[id] = text
          filled += 1
        }
      }
    }
    setBase(nextBase)
    setCells(nextCells)
    toast.success(
      filled
        ? 'Preços em branco preenchidos com o sugerido. Confira e salve.'
        : 'Não havia preço em branco para preencher.',
    )
  }
  const hasVariations = rows.some((row) => row.variationId)
  const productPrice = basePriceCents > 0 ? basePriceCents : 0

  // Na gráfica, a linha sem nenhum preço não fica à venda
  const notForSale = useMemo(() => {
    const out = new Set<string>()
    if (!table?.print || !hasVariations) return out
    for (const row of rows) {
      const key = rowKey(row.variationId)
      const own = toCents(base[key] || '')
      const anyCell = columns.some((column) => {
        const cents = toCents(cells[`${key}|${column.key}`] || '')
        return cents !== null && !Number.isNaN(cents)
      })
      const price = own === null ? productPrice : own
      if (!anyCell && !(price > 0)) out.add(key)
    }
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table, base, cells, columns, productPrice, hasVariations])

  const addColumn = () => {
    const last = Math.max(
      0,
      ...columns.map((item) => toQuantity(item.from) || 0),
    )
    setColumns((current) => [...current, newColumn(last ? last * 2 : 100)])
  }

  const removeColumn = (key: string) => {
    setColumns((current) => current.filter((item) => item.key !== key))
    setCells((current) =>
      Object.fromEntries(
        Object.entries(current).filter(([id]) => !id.endsWith('|' + key)),
      ),
    )
  }

  const save = async () => {
    if (!table) return
    const quantities = columns.map((column) => toQuantity(column.from))
    if (quantities.some((value) => Number.isNaN(value))) {
      toast.error('Informe a quantidade de cada coluna, de 1 em diante.')
      return
    }
    if (new Set(quantities).size !== quantities.length) {
      toast.error('Duas colunas com a mesma quantidade.')
      return
    }
    const min = minimum.trim() ? Number(minimum.trim().replace(',', '.')) : 0
    if (!Number.isFinite(min) || min < 0) {
      toast.error('Informe a quantidade mínima em número.')
      return
    }

    const body: Parameters<typeof savePriceTable>[0]['rows'] = []
    for (const row of rows) {
      const key = rowKey(row.variationId)
      const own = toCents(base[key] || '')
      if (Number.isNaN(own)) {
        toast.error(`Confira o preço de ${row.name}.`)
        return
      }
      const tiers = []
      for (let index = 0; index < columns.length; index += 1) {
        const column = columns[index]
        const cents = toCents(cells[`${key}|${column.key}`] || '')
        if (Number.isNaN(cents)) {
          toast.error(
            `Confira o preço de ${row.name} a partir de ${quantities[index]}.`,
          )
          return
        }
        if (cents !== null) {
          tiers.push({ from: quantities[index], unitPrice: cents })
        }
      }
      body.push({
        variationId: row.variationId,
        ...(row.variationId ? { unitPrice: own } : {}),
        tiers,
      })
    }

    setSaving(true)
    const saved = await savePriceTable({
      productId,
      minQuantity: min > 0 ? min : null,
      rows: body,
    })
    setSaving(false)
    if (!saved.success) {
      toast.error(saved.message || 'Não foi possível gravar a tabela.')
      return
    }
    toast.success('Tabela de preços gravada')
    onSaved?.(min > 0 ? min : null)
    onOpenChange(false)
    for (const key of [
      PRICE_TABLE_QUERY_KEY,
      'price-tiers',
      'product-variations',
      'assembly',
    ]) {
      queryClient.invalidateQueries({ queryKey: [key, productId] })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[min(1100px,95vw)]">
        <DialogHeader>
          <DialogTitle>Tabelar por quantidade</DialogTitle>
          <DialogDescription>
            {productName}: um preço de venda por {unit} para cada quantidade.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-4">
          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          ) : loadError || !table ? (
            <p className="text-sm text-error-700">
              {loadError || 'Não foi possível abrir a tabela deste produto.'}
            </p>
          ) : (
            <TooltipProvider>
              <div className="flex flex-wrap items-end justify-between gap-3">
                {/* A quantidade mínima é do produto inteiro: na tabela de um
                    papel só ela não aparece, e fica como está gravada */}
                <div
                  className={
                    onlyVariationIds
                      ? 'hidden'
                      : 'flex w-[220px] flex-col gap-1.5'
                  }
                >
                  <label
                    htmlFor="price-table-minimum"
                    className="text-sm font-medium text-gray-700"
                  >
                    Quantidade mínima ({unit})
                  </label>
                  <Input
                    id="price-table-minimum"
                    inputMode="decimal"
                    placeholder="Sem mínimo"
                    value={minimum}
                    onChange={(event) => setMinimum(event.target.value)}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {grid?.available && (
                    <Button
                      type="button"
                      size="sm"
                      variant="neutralOutline"
                      LeftIcon={IconWand}
                      onClick={fillSuggested}
                    >
                      Preencher com o sugerido
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="neutralOutline"
                    LeftIcon={IconPlus}
                    onClick={addColumn}
                  >
                    Nova quantidade
                  </Button>
                </div>
              </div>

              {suggested && (
                <p className="rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">
                  As quantidades vieram do último produto tabelado. Altere à
                  vontade e preencha os preços.
                </p>
              )}

              {grid?.available && <GridLegend />}

              <div className="overflow-x-auto rounded-lg border border-gray-200">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-left">
                      <th className="sticky left-0 z-10 min-w-[220px] bg-gray-50 px-3 py-2 font-medium text-gray-700">
                        {hasVariations ? 'Variação' : 'Produto'}
                      </th>
                      <th className="min-w-[150px] px-2 py-2 font-medium text-gray-700">
                        Preço de venda
                      </th>
                      {columns.map((column) => (
                        <th
                          key={column.key}
                          className="min-w-[150px] px-2 py-2"
                        >
                          <span className="block text-xs font-normal text-gray">
                            A partir de
                          </span>
                          <span className="flex items-center gap-1">
                            <Input
                              inputMode="numeric"
                              aria-label="A partir de (quantidade)"
                              className="h-8"
                              value={column.from}
                              onChange={(event) =>
                                setColumns((current) =>
                                  current.map((item) =>
                                    item.key === column.key
                                      ? { ...item, from: event.target.value }
                                      : item,
                                  ),
                                )
                              }
                            />
                            <ActionButton
                              Icon={IconX}
                              variant="neutralGhost"
                              tooltip="Remover a quantidade"
                              onClick={() => removeColumn(column.key)}
                            />
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => {
                      const key = rowKey(row.variationId)
                      return (
                        <tr key={key} className="border-t border-gray-200">
                          <td className="sticky left-0 z-10 bg-white px-3 py-2 align-top font-medium text-gray-900">
                            <span className="flex flex-wrap items-center gap-2">
                              {row.name}
                              {notForSale.has(key) && (
                                <Badge variant="warningLight">
                                  Não fica à venda
                                </Badge>
                              )}
                            </span>
                          </td>
                          <td className="px-2 py-1.5 align-top">
                            {row.variationId ? (
                              <Input
                                inputMode="decimal"
                                aria-label={`Preço de venda de ${row.name}`}
                                className="h-9"
                                startAdornment={
                                  <span className="text-sm">R$</span>
                                }
                                placeholder={
                                  productPrice > 0
                                    ? toText(productPrice)
                                    : '0,00'
                                }
                                value={base[key] ?? ''}
                                onChange={(event) =>
                                  setBase((current) => ({
                                    ...current,
                                    [key]: event.target.value,
                                  }))
                                }
                              />
                            ) : (
                              <span className="flex h-9 items-center text-gray-700">
                                {formatCurrencyToBrl(productPrice)}
                              </span>
                            )}
                            <CostLine
                              cell={gridCell(row.variationId, baseQuantity)}
                              priceCents={
                                row.variationId
                                  ? (toCents(base[key] || '') ?? productPrice)
                                  : productPrice
                              }
                            />
                          </td>
                          {columns.map((column) => (
                            <td
                              key={column.key}
                              className="px-2 py-1.5 align-top"
                            >
                              <Input
                                inputMode="decimal"
                                aria-label={`Preço de ${row.name} a partir de ${column.from}`}
                                className="h-9"
                                startAdornment={
                                  <span className="text-sm">R$</span>
                                }
                                placeholder="—"
                                value={cells[`${key}|${column.key}`] ?? ''}
                                onChange={(event) =>
                                  setCells((current) => ({
                                    ...current,
                                    [`${key}|${column.key}`]:
                                      event.target.value,
                                  }))
                                }
                              />
                              <CostLine
                                cell={gridCell(
                                  row.variationId,
                                  toQuantity(column.from),
                                )}
                                priceCents={toCents(
                                  cells[`${key}|${column.key}`] || '',
                                )}
                                showTotal
                              />
                            </td>
                          ))}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              <div className="space-y-1 text-xs text-gray">
                <p>
                  O preço vale para o pedido inteiro: quem pede a quantidade de
                  uma coluna paga todas as unidades pelo preço dela.
                </p>
                <p>
                  Em branco, vale o preço da quantidade anterior.
                  {hasVariations
                    ? ' Variação sem preço de venda usa o valor do produto.'
                    : ' O preço de venda do produto é o do cadastro.'}
                </p>
                {grid?.available && (
                  <p>
                    O custo e o sugerido vêm da composição do produto, para a
                    quantidade de cada coluna. A margem fica em vermelho quando
                    o preço está abaixo do custo.
                  </p>
                )}
                {table.print && hasVariations && (
                  <p>
                    Na gráfica, a variação sem nenhum preço não fica à venda.
                  </p>
                )}
              </div>
            </TooltipProvider>
          )}
        </DialogBody>
        <DialogFooter>
          <Button
            type="button"
            variant="neutralOutline"
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            isLoading={saving}
            disabled={!table || saving}
            onClick={save}
          >
            Salvar tabela
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
