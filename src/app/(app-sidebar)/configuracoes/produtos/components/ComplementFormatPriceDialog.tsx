'use client'

// Preço do complemento por tamanho da folha (Maicol, 23/12/2026). A
// plastificação custa um valor no A4 e outro no A3: em vez de um complemento
// para cada tamanho, que o vendedor pode escolher errado, o mesmo complemento
// guarda um preço por tamanho. A lista traz os tamanhos dos papéis da
// empresa; no pedido, o tamanho vem do papel do item.
//
// - O tamanho em branco usa o preço do cadastro.
// - É uma tabela ou a outra: gravar aqui tira o preço por quantidade.

import { useEffect, useState } from 'react'

// UI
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

// Actions
import {
  getComplementFormatPrices,
  saveComplementFormatPrices,
} from '@/actions/product-complements'

// Libs
import { formatCurrencyToBrl } from '@/lib/utils'

// Third-party
import { toast } from 'sonner'
import { useQuery } from '@tanstack/react-query'
import { typeBrl } from '@/components/common/BrlInput'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  complementId: string
  complementName: string
  // O preço do cadastro, em centavos por unidade de venda; nulo, sem preço
  basePriceCents: number | null
  // "un", "m²"…
  unit: string
}

const toText = (cents: number | null) =>
  cents === null ? '' : (cents / 100).toFixed(2).replace('.', ',')

// Em branco vale nulo; o que não é número vale "inválido"
const toCents = (text: string): number | null | 'invalid' => {
  const clean = text.trim()
  if (clean === '') return null
  const value = Number(clean.replace(/\./g, '').replace(',', '.'))
  return Number.isFinite(value) && value >= 0
    ? Math.round(value * 100)
    : 'invalid'
}

export function ComplementFormatPriceDialog({
  open,
  onOpenChange,
  complementId,
  complementName,
  basePriceCents,
  unit,
}: Props) {
  const { data, isLoading } = useQuery({
    queryKey: ['complement-format-prices', complementId],
    queryFn: () => getComplementFormatPrices(complementId),
    enabled: open,
    gcTime: 0,
  })
  const [prices, setPrices] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!data) return
    setPrices(
      Object.fromEntries(
        data.rows.map((row) => [row.format, toText(row.unitPrice)]),
      ),
    )
  }, [data])

  const rows = data?.rows ?? []
  const basePlaceholder = toText(basePriceCents) || '0,00'

  const save = async () => {
    const parsed = rows.map((row) => ({
      format: row.format,
      label: row.label,
      unitPrice: toCents(prices[row.format] ?? ''),
    }))
    const wrong = parsed.find((row) => row.unitPrice === 'invalid')
    if (wrong) {
      toast.error(`Confira o preço do tamanho ${wrong.label}.`)
      return
    }
    setSaving(true)
    const res = await saveComplementFormatPrices({
      complementId,
      rows: parsed.map(({ format, unitPrice }) => ({
        format,
        unitPrice: unitPrice as number | null,
      })),
    })
    setSaving(false)
    if (!res.success) {
      toast.error(res.message || 'Não foi possível gravar os preços.')
      return
    }
    toast.success('Preços por tamanho gravados')
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Preço por tamanho da folha</DialogTitle>
          <DialogDescription>
            {`${complementName}: um preço para cada tamanho de papel. No pedido, vale o tamanho do papel do item.`}
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-3">
          {isLoading ? (
            <Skeleton className="h-32 w-full" />
          ) : rows.length === 0 ? (
            <p className="text-sm text-gray">
              Nenhum papel cadastrado ainda. Cadastre os papéis em Cadastros,
              Papéis, e os tamanhos deles aparecem aqui.
            </p>
          ) : (
            <>
              <div className="divide-y divide-gray-100 rounded-lg border border-gray-200">
                {rows.map((row) => (
                  <div
                    key={row.format}
                    className="flex items-center justify-between gap-3 px-4 py-2"
                  >
                    <label
                      htmlFor={`format-price-${row.format}`}
                      className="text-sm font-medium text-gray-900"
                    >
                      {row.label}
                    </label>
                    <div className="w-40">
                      <Input
                        id={`format-price-${row.format}`}
                        inputMode="numeric"
                        placeholder={basePlaceholder}
                        startAdornment={<span className="text-sm">R$</span>}
                        value={prices[row.format] ?? ''}
                        onChange={(event) =>
                          setPrices({
                            ...prices,
                            [row.format]: typeBrl(event.target.value),
                          })
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-xs text-gray">
                {basePriceCents === null
                  ? `Preço por ${unit}. O tamanho em branco fica sem preço próprio.`
                  : `Preço por ${unit}. O tamanho em branco usa o preço do cadastro, ${formatCurrencyToBrl(basePriceCents)}.`}
              </p>
              {data?.hasTiers && (
                <p className="rounded-lg bg-warning-50 px-3 py-2 text-xs text-warning-700">
                  Este processo tem preço por quantidade. Ao gravar um preço por
                  tamanho, o preço por quantidade deixa de valer.
                </p>
              )}
            </>
          )}
        </DialogBody>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
          {rows.length > 0 && (
            <Button type="button" isLoading={saving} onClick={save}>
              Salvar
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
