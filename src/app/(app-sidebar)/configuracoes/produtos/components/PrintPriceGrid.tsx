'use client'

// A tabela de papel e cores do produto de gráfica rápida no LITE (desenho
// de 17/12/2026, retomado em 20/12/2026), na ordem do pedido: formato, papel
// e cores. A pessoa marca os formatos, as cores e os papéis em que vende; a
// tabela nasce com um bloco por formato, uma linha por papel e uma coluna
// por cores, e ela digita o preço de venda de cada combinação, um a um, pelo
// preço de mercado.
//
// Aqui não há custo nem preço sugerido (Maicol, 20/12/2026: "sem nada de
// custos, os custos entram só no PRO"). Por baixo cada combinação é uma
// variação do produto com o papel e as cores: é a mesma tabela que o PRO
// mostra na composição, com o custo ao lado.

// React
import { useState } from 'react'

// UI
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { ActionButton } from '@/components/common/ActionButton'
import { PermissionGate } from '@/components/common/PermissionGate'
import { PaperPicker } from '@/components/common/PaperPicker'

// Consts
import { sheetFormatObj } from '@/consts/papers'
import type { SheetFormat } from '@/app/(app-sidebar)/cadastros/papeis/types'
import { PRINT_COLORS } from '@/app/(app-sidebar)/vendas/orcamentos/components/QuotationItems/PaperColorsPicker'

// Icons
import { IconPencil, IconPlus, IconTrash, IconX } from '@tabler/icons-react'
import { ICON_SIZE } from '@/components/ui/icon'

export type PrintRow = {
  id?: string
  name: string
  unitPrice: number | null
  hasOwnTiers?: boolean
  paper?: {
    id: string
    name: string
    grammage?: number | null
    sheetFormat?: string | null
  } | null
  colors?: string | null
}

// O papel do cadastro: a variação gravada traz só o id e o nome dele
export type GridPaper = {
  id: string
  name: string
  grammage?: number | null
  sheetFormat?: string | null
}

const EDIT = ['product_settings:products:edit']
const VALUES = ['values:values:view']

const FORMAT_ORDER: SheetFormat[] = ['A4', 'A3', 'SRA3', 'A3_PLUS', 'CUSTOM']
// O nome que a gráfica usa: "Super A3", como nos papéis cadastrados
const formatLabel = (format: SheetFormat) =>
  format === 'SRA3'
    ? 'Super A3'
    : format === 'CUSTOM'
      ? 'Outro tamanho'
      : sheetFormatObj[format].text
// Centavos (com fração) em reais: o print custa frações de centavo
const money = (cents: number) =>
  `R$ ${(cents / 100).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 3,
  })}`

interface Props {
  rows: PrintRow[]
  // Os papéis do cadastro, para o formato e a gramatura de cada linha
  papers: GridPaper[]
  unit: string
  // Muda a linha na tela; grava ao sair do campo
  onChange: (index: number, patch: Partial<PrintRow>) => void
  onPersist: (rows: PrintRow[]) => void
  // Abre o preço por quantidade das combinações de um papel (o lápis da
  // linha). Sem ela, com o produto ainda não salvo, o lápis não aparece
  // No PRO, com a composição montada: o custo e o preço sugerido de cada
  // combinação, em centavos por unidade, embaixo do preço (20/12/2026)
  costs?: {
    [variationId: string]: { unitCost: number; suggested: number }
  }
  onTiers?: (
    paper: { id: string; name: string },
    variationIds: string[],
  ) => void
}

export function PrintPriceGrid({
  rows,
  papers: registered,
  unit,
  onChange,
  onPersist,
  onTiers,
  costs,
}: Props) {
  // O formato e a gramatura vêm do cadastro do papel
  const paperOf = (row: PrintRow): GridPaper => ({
    ...row.paper!,
    ...(registered.find((item) => item.id === row.paper!.id) ?? {}),
  })
  const formatOfRow = (row: PrintRow) =>
    (paperOf(row).sheetFormat || 'CUSTOM') as SheetFormat
  const indexed = rows.map((row, index) => ({ row, index }))
  const printRows = indexed.filter(({ row }) => row.paper?.id && row.colors)
  if (printRows.length === 0) return null

  const colors = PRINT_COLORS.filter((item) =>
    printRows.some(({ row }) => row.colors === item.value),
  )
  const formats = FORMAT_ORDER.filter((format) =>
    printRows.some(({ row }) => formatOfRow(row) === format),
  )

  return (
    <div className="space-y-4">
      {formats.map((format) => {
        const inFormat = printRows.filter(
          ({ row }) => formatOfRow(row) === format,
        )
        const papers = inFormat
          .map(({ row }) => paperOf(row))
          .filter(
            (paper, i, list) =>
              list.findIndex((item) => item.id === paper.id) === i,
          )

        return (
          <div
            key={format}
            className="overflow-hidden rounded-lg border border-gray-200"
          >
            <div className="flex flex-wrap items-baseline gap-x-2 bg-gray-50 px-3 py-2">
              <p className="text-sm font-semibold text-gray-900">
                {formatLabel(format)}
              </p>
            </div>
            {/* Cada cor tem largura para o preço inteiro (Maicol, 21/12/2026);
                com muitas cores a tabela rola para o lado, com a barra à
                vista */}
            <div className="scrollbar-visible overflow-x-auto">
              <table
                className="w-full table-fixed text-sm"
                style={{ minWidth: 170 + 88 + colors.length * 180 }}
              >
                <thead>
                  <tr className="border-b border-gray-200 text-left text-xs font-medium text-gray-600">
                    <th className="w-[170px] px-3 py-2 font-medium">Papel</th>
                    {colors.map((item) => (
                      <th
                        key={item.value}
                        className="px-2 py-2 font-medium"
                        title={item.label}
                      >
                        {item.value}
                      </th>
                    ))}
                    <th className="w-[88px]" />
                  </tr>
                </thead>
                <tbody>
                  {papers.map((paper) => (
                    <tr
                      key={paper.id}
                      className="border-b border-gray-100 align-top last:border-b-0"
                    >
                      <td className="px-3 py-2">
                        <p className="font-medium text-gray-900">
                          {paper.name}
                        </p>
                        {paper.grammage ? (
                          <p className="text-xs text-gray-500">
                            {paper.grammage} g/m²
                          </p>
                        ) : null}
                      </td>
                      {colors.map((item) => {
                        const cell = inFormat.find(
                          ({ row }) =>
                            row.paper?.id === paper.id &&
                            row.colors === item.value,
                        )
                        return (
                          <td key={item.value} className="px-2 py-2">
                            {cell ? (
                              <PriceCell
                                row={cell.row}
                                unit={unit}
                                label={`${paper.name} ${item.value}`}
                                cost={
                                  cell.row.id ? costs?.[cell.row.id] : undefined
                                }
                                onChange={(patch) =>
                                  onChange(cell.index, patch)
                                }
                                onBlur={() => onPersist(rows)}
                                onRemove={() =>
                                  onPersist(
                                    rows.filter((_, i) => i !== cell.index),
                                  )
                                }
                              />
                            ) : (
                              <PermissionGate permissions={EDIT}>
                                <ActionButton
                                  Icon={IconPlus}
                                  variant="ghost"
                                  tooltip={`Vender ${paper.name} em ${item.value}`}
                                  onClick={() =>
                                    onPersist([
                                      ...rows,
                                      {
                                        name: `${paper.name} · ${item.value}`,
                                        unitPrice: null,
                                        paper: {
                                          id: paper.id,
                                          name: paper.name,
                                        },
                                        colors: item.value,
                                      },
                                    ])
                                  }
                                />
                              </PermissionGate>
                            )}
                          </td>
                        )
                      })}
                      <td className="px-1 py-2 text-right">
                        <PermissionGate permissions={EDIT}>
                          <div className="flex justify-end gap-1">
                            {onTiers ? (
                              <ActionButton
                                Icon={IconPencil}
                                variant="ghost"
                                tooltip={
                                  inFormat.some(
                                    ({ row }) =>
                                      row.paper?.id === paper.id &&
                                      row.hasOwnTiers,
                                  )
                                    ? `Preço por quantidade de ${paper.name} (já tabelado)`
                                    : `Preço por quantidade de ${paper.name}`
                                }
                                onClick={() =>
                                  onTiers(
                                    paper,
                                    inFormat
                                      .filter(
                                        ({ row }) =>
                                          row.paper?.id === paper.id && row.id,
                                      )
                                      .map(({ row }) => row.id as string),
                                  )
                                }
                              />
                            ) : null}
                            <ActionButton
                              Icon={IconTrash}
                              variant="errorGhost"
                              tooltip={`Tirar ${paper.name} deste produto`}
                              onClick={() =>
                                onPersist(
                                  rows.filter(
                                    (row) =>
                                      !(
                                        row.paper?.id === paper.id && row.colors
                                      ),
                                  ),
                                )
                              }
                            />
                          </div>
                        </PermissionGate>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function PriceCell({
  row,
  unit,
  label,
  cost,
  onChange,
  onBlur,
  onRemove,
}: {
  row: PrintRow
  unit: string
  label: string
  cost?: { unitCost: number; suggested: number }
  onChange: (patch: Partial<PrintRow>) => void
  onBlur: () => void
  onRemove: () => void
}) {
  return (
    <PermissionGate
      permissions={VALUES}
      fallback={<span className="text-gray-500">••••••</span>}
    >
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-1">
          <Input
            aria-label={`Preço de venda por ${unit}: ${label}`}
            inputMode="numeric"
            placeholder="0,00"
            className="h-9"
            startAdornment={<span className="text-sm">R$</span>}
            // O campo de valor do sistema: vírgula e duas casas, e os
            // algarismos digitados entram pelos centavos
            value={
              row.unitPrice === null
                ? ''
                : (row.unitPrice / 100).toLocaleString('pt-BR', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })
            }
            onChange={(event) => {
              const digits = event.target.value.replace(/[^0-9]/g, '')
              onChange({ unitPrice: digits === '' ? null : Number(digits) })
            }}
            onBlur={onBlur}
          />
          <PermissionGate permissions={EDIT}>
            <button
              type="button"
              className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              title="Não vender nesta combinação"
              onClick={onRemove}
            >
              <IconX size={ICON_SIZE.sm} aria-hidden />
              <span className="sr-only">
                Não vender nesta combinação: {label}
              </span>
            </button>
          </PermissionGate>
        </div>
        {cost ? (
          <p className="text-xs text-gray-500">
            {`Custo ${money(cost.unitCost)} · Sugerido ${money(cost.suggested)}`}
          </p>
        ) : null}
      </div>
    </PermissionGate>
  )
}

type SelectablePaper = GridPaper

const chip = (on: boolean) =>
  on
    ? 'rounded-full border border-brand-300 bg-brand-50 px-3 py-1 text-sm font-medium text-brand-700'
    : 'rounded-full border border-gray-300 bg-white px-3 py-1 text-sm text-gray-700 hover:bg-gray-50'

/**
 * A escolha à vista, na ordem do pedido (Maicol, 17/12/2026): os formatos,
 * os papéis de cada formato e as cores em que o produto é vendido. Marcar
 * inclui as combinações na tabela, com o preço em branco; desmarcar tira. O
 * que já tem preço pede confirmação antes de sair.
 */
export function PrintSelection({
  rows,
  papers,
  onPersist,
}: {
  rows: PrintRow[]
  papers: SelectablePaper[]
  onPersist: (rows: PrintRow[]) => void
}) {
  const printRows = rows.filter((row) => row.paper?.id && row.colors)
  // O formato vem do cadastro do papel
  const formatOf = (paper: { id: string; sheetFormat?: string | null }) =>
    ((papers.find((item) => item.id === paper.id)?.sheetFormat ??
      paper.sheetFormat) ||
      'CUSTOM') as SheetFormat
  const usedPapers = new Set(printRows.map((row) => row.paper!.id))
  const usedColors = new Set(printRows.map((row) => row.colors as string))
  const usedFormats = new Set(printRows.map((row) => formatOf(row.paper!)))

  // O formato e as cores marcados antes de haver papel: ficam só na tela
  const [formats, setFormats] = useState<SheetFormat[]>([])
  const [colors, setColors] = useState<string[]>([])
  // A retirada que espera confirmação: há preço digitado
  const [pending, setPending] = useState<{
    label: string
    next: PrintRow[]
  } | null>(null)

  const formatOn = (format: SheetFormat) =>
    usedFormats.has(format) || formats.includes(format)
  const colorOn = (value: string) =>
    usedColors.has(value) || colors.includes(value)
  const activeColors = PRINT_COLORS.filter((item) => colorOn(item.value))
  const available = FORMAT_ORDER.filter((format) =>
    papers.some((paper) => formatOf(paper) === format),
  )

  const combination = (paper: SelectablePaper, value: string): PrintRow => ({
    name: `${paper.name} · ${value}`,
    unitPrice: null,
    paper: { id: paper.id, name: paper.name },
    colors: value,
  })

  // Tira as linhas; se alguma já tem preço, pergunta antes
  const remove = (label: string, gone: (row: PrintRow) => boolean) => {
    const next = rows.filter(
      (row) => !(row.paper?.id && row.colors && gone(row)),
    )
    const adjusted = rows.some(
      (row) =>
        row.paper?.id &&
        row.colors &&
        gone(row) &&
        (row.unitPrice !== null || row.hasOwnTiers),
    )
    if (adjusted) setPending({ label, next })
    else onPersist(next)
  }

  const toggleFormat = (format: SheetFormat) => {
    if (!formatOn(format)) {
      setFormats((current) => [...current, format])
      return
    }
    setFormats((current) => current.filter((item) => item !== format))
    if (usedFormats.has(format)) {
      remove(formatLabel(format), (row) => formatOf(row.paper!) === format)
    }
  }

  // Os papéis entram vários de uma vez, pela mesma caixa do resto do
  // sistema (Maicol, 20/12/2026); quem já está na tabela sai pela lixeira
  // da linha dele
  const [picked, setPicked] = useState<string[]>([])
  const freePapers = available
    .filter(formatOn)
    .flatMap((format) =>
      papers.filter(
        (paper) => formatOf(paper) === format && !usedPapers.has(paper.id),
      ),
    )
  const addPicked = () => {
    const list = freePapers.filter((paper) => picked.includes(paper.id))
    setPicked([])
    if (list.length === 0 || activeColors.length === 0) return
    onPersist([
      ...rows,
      ...list.flatMap((paper) =>
        activeColors.map((item) => combination(paper, item.value)),
      ),
    ])
  }

  const toggleColor = (value: string) => {
    if (colorOn(value)) {
      setColors((current) => current.filter((item) => item !== value))
      if (usedColors.has(value)) remove(value, (row) => row.colors === value)
      return
    }
    setColors((current) => [...current, value])
    const chosen = papers.filter((paper) => usedPapers.has(paper.id))
    if (chosen.length) {
      onPersist([...rows, ...chosen.map((paper) => combination(paper, value))])
    }
  }

  if (papers.length === 0) {
    return (
      <p className="text-sm text-gray">
        Cadastre os papéis em Cadastros › Papéis, com o nome, a gramatura e o
        formato. Depois volte aqui para marcar em quais este produto é vendido.
      </p>
    )
  }

  return (
    <PermissionGate permissions={EDIT}>
      <div className="space-y-3">
        <div className="space-y-1.5">
          <p className="text-sm font-medium text-gray-700">Formatos</p>
          <div className="flex flex-wrap gap-2">
            {available.map((format) => (
              <button
                key={format}
                type="button"
                aria-pressed={formatOn(format)}
                className={chip(formatOn(format))}
                onClick={() => toggleFormat(format)}
              >
                {formatLabel(format)}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-1.5">
          <p className="text-sm font-medium text-gray-700">Cores</p>
          <div className="flex flex-wrap gap-2">
            {PRINT_COLORS.map((item) => (
              <button
                key={item.value}
                type="button"
                title={item.label}
                aria-pressed={colorOn(item.value)}
                className={chip(colorOn(item.value))}
                onClick={() => toggleColor(item.value)}
              >
                {item.value}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-1.5">
          <p className="text-sm font-medium text-gray-700">Papéis</p>
          {available.filter(formatOn).length === 0 ? (
            <p className="text-sm text-gray">
              Marque um formato para ver os papéis dele.
            </p>
          ) : activeColors.length === 0 ? (
            <p className="text-sm text-gray">
              Marque as cores antes de acrescentar os papéis.
            </p>
          ) : freePapers.length === 0 ? (
            <p className="text-sm text-gray">
              Todos os papéis destes formatos já estão na tabela.
            </p>
          ) : (
            // Os papéis marcados entram ao fechar a lista (Maicol,
            // 21/12/2026): com o botão Acrescentar ao lado, quem marcava e
            // ia direto ao Salvar ficava sem papel no produto
            <PaperPicker
              id="print-grid-paper"
              papers={freePapers}
              value={picked}
              onChange={setPicked}
              onClose={addPicked}
            />
          )}
        </div>
        {pending ? (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-warning-200 bg-warning-25 px-3 py-2">
            <p className="text-sm text-gray-800">
              {`${pending.label} tem preço na tabela. Tirar apaga esses preços.`}
            </p>
            <Button
              type="button"
              size="sm"
              variant="neutralOutline"
              onClick={() => setPending(null)}
            >
              Manter
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                onPersist(pending.next)
                setPending(null)
              }}
            >
              Tirar
            </Button>
          </div>
        ) : null}
      </div>
    </PermissionGate>
  )
}
