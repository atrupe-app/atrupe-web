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
  getPriceTable,
  savePriceTable,
  type PriceTable,
} from '@/actions/product-variations'

// Libs
import { formatCurrencyToBrl } from '@/lib/utils'

// Third-party
import { toast } from 'sonner'
import { useQuery, useQueryClient } from '@tanstack/react-query'

// Icons
import { IconPlus, IconX } from '@tabler/icons-react'

export const PRICE_TABLE_QUERY_KEY = 'price-table'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  productId: string
  productName: string
  // O preço de venda como está no cadastro agora, em centavos por unidade
  // de venda (pode ainda não estar salvo)
  basePriceCents: number
  // A quantidade mínima como está no cadastro agora
  minQuantity: number | null
  // Depois de gravar: o cadastro acompanha a quantidade mínima
  onSaved?: (minQuantity: number | null) => void
}

// Uma coluna: a quantidade "a partir de". A chave não muda quando a
// quantidade é editada, para as células continuarem na coluna
type Column = { key: string; from: string }

const rowKey = (variationId: string | null) => variationId ?? 'produto'

const toText = (cents: number | null | undefined) =>
  cents === null || cents === undefined
    ? ''
    : (cents / 100).toFixed(2).replace('.', ',')

// "1,50", "1.50" ou "1.234,50": centavos; em branco, nulo; inválido, NaN
const toCents = (text: string): number | null => {
  const clean = text.trim()
  if (!clean) return null
  const normal = clean.includes(',')
    ? clean.replace(/\./g, '').replace(',', '.')
    : clean
  const value = Number(normal)
  return Number.isFinite(value) && value >= 0 ? Math.round(value * 100) : NaN
}

const toQuantity = (text: string) => {
  const value = Number(text.trim().replace(',', '.'))
  return Number.isInteger(value) && value >= 1 ? value : NaN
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
}: Props) {
  const queryClient = useQueryClient()
  const { data: res, isLoading } = useQuery({
    enabled: open,
    queryKey: [PRICE_TABLE_QUERY_KEY, productId],
    queryFn: () => getPriceTable({ productId }),
  })
  const table: PriceTable | null = res?.success ? res.data : null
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
    setMinimum(
      minQuantity && minQuantity > 0
        ? String(minQuantity).replace('.', ',')
        : '',
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, table])

  const unit = unitSymbol[(table?.unitKind as UnitKind) || 'UNITY'] || 'un'
  const rows = table?.rows || []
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
                <div className="flex w-[220px] flex-col gap-1.5">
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

              {suggested && (
                <p className="rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">
                  As quantidades vieram do último produto tabelado. Altere à
                  vontade e preencha os preços.
                </p>
              )}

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
                          <td className="sticky left-0 z-10 bg-white px-3 py-2 font-medium text-gray-900">
                            <span className="flex flex-wrap items-center gap-2">
                              {row.name}
                              {notForSale.has(key) && (
                                <Badge variant="warningLight">
                                  Não fica à venda
                                </Badge>
                              )}
                            </span>
                          </td>
                          <td className="px-2 py-1.5">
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
                              <span className="text-gray-700">
                                {formatCurrencyToBrl(productPrice)}
                              </span>
                            )}
                          </td>
                          {columns.map((column) => (
                            <td key={column.key} className="px-2 py-1.5">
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
