'use client'

// A variação do impresso em duas caixas de escolha (gráfica rápida,
// 13/12/2026): o papel e as cores. O produto com 4 papéis e 4 cores tem 16
// variações, e achar uma delas numa lista comprida é o que travava a venda.
// Só vale quando toda variação tem papel e cores, sem combinação repetida;
// senão, o item usa a caixa única de variação.

import { useEffect, useState } from 'react'

// UI
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

// Types
import type { ProductVariationItem } from '@/actions/product-variations'

/** O rótulo das cores: frente x verso. */
export const PRINT_COLORS: { value: string; label: string }[] = [
  { value: '4x0', label: '4x0 · colorido na frente' },
  { value: '4x1', label: '4x1 · colorido na frente, preto no verso' },
  { value: '4x4', label: '4x4 · colorido frente e verso' },
  { value: '1x0', label: '1x0 · preto na frente' },
  { value: '1x1', label: '1x1 · preto frente e verso' },
]

// O formato na ordem do pedido (Maicol, 20/12/2026): formato, papel, cores
const FORMAT_ORDER = ['A4', 'A3', 'SRA3', 'A3_PLUS', 'CUSTOM']
const FORMAT_LABEL: { [key: string]: string } = {
  A4: 'A4',
  A3: 'A3',
  SRA3: 'Super A3',
  A3_PLUS: 'A3+',
  CUSTOM: 'Outro tamanho',
}
const formatOf = (paper?: { sheetFormat?: string | null } | null) =>
  paper?.sheetFormat || 'CUSTOM'

/**
 * O nome do papel sem o formato no fim ("Couché 115 g · A4" vira "Couché
 * 115 g"), quando o formato já foi escolhido na caixa ao lado.
 */
export const paperNameWithoutFormat = (name: string, format: string) => {
  const endings = [FORMAT_LABEL[format], format === 'SRA3' ? 'SRA3' : null]
  for (const ending of endings) {
    if (!ending) continue
    const cut = name.match(
      new RegExp(`^(.+?)\\s*[·\\-–|/]?\\s*${ending.replace('+', '\\+')}$`, 'i'),
    )
    if (cut && cut[1].trim()) return cut[1].trim()
  }
  return name
}

export const printColorsLabel = (value?: string | null) =>
  PRINT_COLORS.find((item) => item.value === value)?.label ?? value ?? ''

/** Toda variação com papel e cores, e cada par uma vez só. */
export function pickableByPaperAndColors(variations: ProductVariationItem[]) {
  if (variations.length < 2) return false
  const pairs = new Set<string>()
  for (const variation of variations) {
    if (!variation.paper?.id || !variation.colors) return false
    const pair = `${variation.paper.id}|${variation.colors}`
    if (pairs.has(pair)) return false
    pairs.add(pair)
  }
  return true
}

interface Props {
  variations: ProductVariationItem[]
  variationId: string | null
  onChoose: (variationId: string) => void
  // A escolha ficou incompleta (trocou o formato ou o papel): o item não
  // pode continuar com o preço da combinação anterior
  onClear?: () => void
}

export function PaperColorsPicker({
  variations,
  variationId,
  onChoose,
  onClear,
}: Props) {
  const chosen = variations.find((item) => item.id === variationId)
  const [paperId, setPaperId] = useState<string | undefined>(chosen?.paper?.id)
  const [colors, setColors] = useState<string | undefined>(
    chosen?.colors ?? undefined,
  )
  // O formato só é perguntado quando o produto vende em mais de um
  const formats = FORMAT_ORDER.filter((item) =>
    variations.some((variation) => formatOf(variation.paper) === item),
  )
  const askFormat = formats.length > 1
  const [format, setFormat] = useState<string | undefined>(
    chosen ? formatOf(chosen.paper) : undefined,
  )

  // O item reaberto ou zerado volta ao que a variação escolhida diz
  useEffect(() => {
    // Sem variação escolhida, o que a pessoa já marcou continua na tela
    if (!chosen) return
    setPaperId(chosen.paper?.id)
    setColors(chosen.colors ?? undefined)
    setFormat(formatOf(chosen.paper))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variationId])

  const activeFormat = askFormat ? format : formats[0]
  // Os papéis do formato escolhido, sem repetir o formato no nome
  const papers = Array.from(
    new Map(
      variations
        .filter((item) => !askFormat || formatOf(item.paper) === activeFormat)
        .map(
          (item) =>
            [
              item.paper!.id,
              askFormat && activeFormat
                ? paperNameWithoutFormat(item.paper!.name, activeFormat)
                : item.paper!.name,
            ] as const,
        ),
    ).entries(),
  )
  // As cores que o papel escolhido tem; sem papel, todas as do produto
  const available = new Set(
    variations
      .filter((item) => !paperId || item.paper?.id === paperId)
      .map((item) => item.colors as string),
  )
  const colorOptions = PRINT_COLORS.filter((item) => available.has(item.value))

  const resolve = (nextPaper?: string, nextColors?: string) => {
    const match = variations.find(
      (item) => item.paper?.id === nextPaper && item.colors === nextColors,
    )
    if (match) onChoose(match.id)
    else onClear?.()
  }

  return (
    <div
      className={
        askFormat
          ? 'grid w-full gap-4 sm:grid-cols-3'
          : 'grid w-full gap-4 sm:grid-cols-2'
      }
    >
      {askFormat && (
        <div className="space-y-1.5">
          <label
            htmlFor="item-format"
            className="text-sm font-medium text-gray-700"
          >
            Formato
          </label>
          <Select
            value={format ?? ''}
            onValueChange={(value) => {
              setFormat(value)
              // O papel de outro formato sai da escolha; com um papel só no
              // formato, ele já entra
              const inFormat = Array.from(
                new Set(
                  variations
                    .filter((item) => formatOf(item.paper) === value)
                    .map((item) => item.paper!.id),
                ),
              )
              const nextPaper = inFormat.length === 1 ? inFormat[0] : undefined
              setPaperId(nextPaper)
              const keeps =
                !!nextPaper &&
                variations.some(
                  (item) =>
                    item.paper?.id === nextPaper && item.colors === colors,
                )
              if (!keeps) setColors(undefined)
              resolve(nextPaper, keeps ? colors : undefined)
            }}
          >
            <SelectTrigger id="item-format">
              <SelectValue placeholder="Escolha o formato" />
            </SelectTrigger>
            <SelectContent>
              {formats.map((item) => (
                <SelectItem key={item} value={item}>
                  {FORMAT_LABEL[item]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      <div className="space-y-1.5">
        <label
          htmlFor="item-paper"
          className="text-sm font-medium text-gray-700"
        >
          Papel
        </label>
        <Select
          value={paperId ?? ''}
          onValueChange={(value) => {
            setPaperId(value)
            // As cores que o papel novo não tem saem da escolha
            const keeps = variations.some(
              (item) => item.paper?.id === value && item.colors === colors,
            )
            const only = variations.filter((item) => item.paper?.id === value)
            const nextColors = keeps
              ? colors
              : only.length === 1
                ? (only[0].colors as string)
                : undefined
            setColors(nextColors)
            resolve(value, nextColors)
          }}
        >
          <SelectTrigger id="item-paper" disabled={askFormat && !format}>
            <SelectValue placeholder="Escolha o papel" />
          </SelectTrigger>
          <SelectContent>
            {papers.map(([id, name]) => (
              <SelectItem key={id} value={id}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <label
          htmlFor="item-colors"
          className="text-sm font-medium text-gray-700"
        >
          Cores
        </label>
        <Select
          value={colors ?? ''}
          onValueChange={(value) => {
            setColors(value)
            resolve(paperId, value)
          }}
        >
          <SelectTrigger id="item-colors">
            <SelectValue placeholder="Escolha as cores" />
          </SelectTrigger>
          <SelectContent>
            {colorOptions.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {!variationId && (
        <p
          className={
            askFormat
              ? 'text-xs text-gray sm:col-span-3'
              : 'text-xs text-gray sm:col-span-2'
          }
        >
          {askFormat
            ? 'Escolha o formato, o papel e as cores para o preço e o nome do item.'
            : 'Escolha o papel e as cores para o preço e o nome do item.'}
        </p>
      )}
    </div>
  )
}
