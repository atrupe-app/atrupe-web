'use client'

// A lista para digitar os preços (31/12/2026): é o passo dos preços na conta
// sem a IA, e a conferência do que seguiu com o preço de fábrica. Só o que a
// pessoa mexeu é gravado.

import { useMemo, useState } from 'react'
import { IconCheck, IconFileSpreadsheet, IconSearch } from '@tabler/icons-react'
import { toast } from 'sonner'

import { formatCents, parseCents, typeBrl } from '@/components/common/BrlInput'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Icon } from '@/components/ui/icon'
import { Input } from '@/components/ui/input'
import type { SetupProduct } from '@/types/account-setup'
import { DoneLine, Panel, Question } from './pieces'
import { PRICE_FIELD, PriceHead, PriceLine } from './PriceTable'
import { Shell } from './Shell'
import { SoldBy, plural } from './units'
import { useWelcome } from './welcome-context'

interface Edit {
  // Em branco, o produto fica como está
  price: string
  quantity: number
}

export type PriceItem = { productId: string; price: number; quantity: number }

const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

export function PriceList({
  products,
  review,
  applying,
  onApply,
  onSheet,
}: {
  products: SetupProduct[]
  // "Conferir os outros": a lista abre só com o que falta
  review: boolean
  applying: boolean
  onApply: (items: PriceItem[]) => void
  onSheet: () => void
}) {
  const { note, skip, skipping, later } = useWelcome()
  const [search, setSearch] = useState('')
  const [showAll, setShowAll] = useState(!review)
  const [edits, setEdits] = useState<Record<string, Edit>>({})

  const groups = useMemo(() => {
    const words = plain(search).split(/\s+/).filter(Boolean)
    const shown = products.filter((product) => {
      if (!showAll && !product.pending) return false
      const name = plain(`${product.name} ${product.sector} ${product.group}`)
      return words.every((word) => name.includes(word))
    })
    const bySector = new Map<string, SetupProduct[]>()
    for (const product of shown) {
      const rows = bySector.get(product.sector)
      if (rows) rows.push(product)
      else bySector.set(product.sector, [product])
    }
    return Array.from(bySector.entries())
  }, [products, search, showAll])

  const items = products.flatMap((product): PriceItem[] => {
    const edit = edits[product.id]
    const price = edit ? parseCents(edit.price) : 0
    if (!edit || !price) return []
    const same =
      !product.pending &&
      price === product.price &&
      edit.quantity === product.quantity
    return same
      ? []
      : [{ productId: product.id, price, quantity: edit.quantity }]
  })

  const editOf = (product: SetupProduct): Edit =>
    edits[product.id] ?? {
      price: product.pending ? '' : formatCents(product.price),
      quantity: product.quantity,
    }
  const edit = (product: SetupProduct, change: Partial<Edit>) =>
    setEdits((current) => ({
      ...current,
      [product.id]: { ...editOf(product), ...change },
    }))

  const apply = () => {
    if (items.length > 500) {
      toast.error('Aplique até 500 preços de cada vez.')
      return
    }
    onApply(items)
  }

  const pending = products.some((product) => product.pending)

  return (
    <Shell
      label="Pergunta 2 de 5"
      current="prices"
      foot={
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <span className="text-sm text-gray-700" role="status">
            {items.length
              ? `${plural(items.length, 'preço', 'preços')} para aplicar`
              : 'Preencha só o que você vende. O resto fica como está.'}
          </span>
          <span className="flex gap-2 max-lg:w-full">
            <Button
              type="button"
              variant="neutralGhost"
              className="max-lg:h-11 max-lg:flex-1"
              isLoading={skipping}
              disabled={applying}
              onClick={() => (review ? later() : skip('prices'))}
            >
              {review ? 'Continuar depois' : 'Pular por agora'}
            </Button>
            <Button
              type="button"
              LeftIcon={IconCheck}
              className="max-lg:h-11 max-lg:flex-1"
              isLoading={applying}
              disabled={!items.length}
              onClick={apply}
            >
              Aplicar
            </Button>
          </span>
        </div>
      }
    >
      {note && <DoneLine>{note}</DoneLine>}
      {review ? (
        <Question
          title={
            pending
              ? 'Estes seguem com o preço de fábrica.'
              : 'Todos os preços já são seus.'
          }
          text="Acerte os que você vende. Os que você não vende podem ficar como estão."
        />
      ) : (
        <Question
          title="Quais são os que mais saem, e por quanto?"
          text="Digite o preço dos que mais saem. Uns cinco já bastam para começar."
        />
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Input
          type="search"
          value={search}
          aria-label="Buscar produto"
          placeholder="Buscar produto"
          startAdornment={<Icon icon={IconSearch} size="sm" />}
          className="min-w-[200px] flex-1"
          onChange={(event) => setSearch(event.target.value)}
        />
        <Button
          type="button"
          variant="neutralOutline"
          LeftIcon={IconFileSpreadsheet}
          className="h-[var(--campo-h)]"
          disabled={applying}
          onClick={onSheet}
        >
          Enviar planilha
        </Button>
        {review && (
          <label className="flex min-h-10 items-center gap-2 text-sm text-gray-700">
            <Checkbox
              checked={showAll}
              onCheckedChange={(on) => setShowAll(on === true)}
            />
            Mostrar também os que já têm o seu preço
          </label>
        )}
      </div>
      <div className="space-y-4">
        {groups.map(([sector, rows]) => (
          <section key={sector} aria-label={sector} className="space-y-2">
            <h3 className="text-sm font-semibold text-gray-700">{sector}</h3>
            <Panel className="overflow-hidden">
              <PriceHead />
              <ul className="divide-y divide-gray-100">
                {rows.map((product) => {
                  const { price, quantity } = editOf(product)
                  return (
                    <PriceLine
                      key={product.id}
                      product={
                        <span className="text-sm font-medium text-gray-800">
                          {product.name}
                        </span>
                      }
                      soldBy={
                        <SoldBy
                          id={`lote-${product.id}`}
                          product={product.name}
                          unit={product.unit}
                          quantity={quantity}
                          disabled={applying}
                          onChange={(value) =>
                            edit(product, { quantity: value })
                          }
                        />
                      }
                      price={
                        <Input
                          inputMode="numeric"
                          aria-label={`Preço de ${product.name}`}
                          startAdornment={<span className="text-sm">R$</span>}
                          placeholder={formatCents(product.price)}
                          className={PRICE_FIELD}
                          value={price}
                          disabled={applying}
                          onChange={(event) =>
                            edit(product, {
                              price: typeBrl(event.target.value),
                            })
                          }
                        />
                      }
                    />
                  )
                })}
              </ul>
            </Panel>
          </section>
        ))}
        {!groups.length && (
          <Panel className="px-4 py-6 text-center text-sm text-gray-600">
            {search
              ? 'Nenhum produto com esse nome.'
              : 'Nenhum produto espera preço.'}
          </Panel>
        )}
      </div>
    </Shell>
  )
}
