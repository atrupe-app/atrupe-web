'use client'

// Ativar e inativar o setor (Maicol, 27/11/2026).
//
// A conta nova nasce com os setores de produção inativos e sem produtos. Na
// primeira ativação de cada setor aparece a lista dos produtos de fábrica
// dele, toda marcada: a pessoa desmarca o que não vende, e só o que ficou
// marcado é criado. Da segunda vez em diante o setor só volta.
//
// Inativar o setor inativa os produtos dele e tira a etapa dos produtos de
// outros setores que passam por ele; a janela avisa quantos são antes.

import { useMemo, useState } from 'react'

import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'

export type BaseProduct = {
  code: string
  name: string
  group: string
  unit: string
}

export type InactivationImpact = {
  ownProducts: number
  passingProducts: number
}

export function ActivateSectorDialog({
  sectorName,
  products,
  saving,
  onCancel,
  onConfirm,
}: {
  sectorName: string
  products: BaseProduct[]
  saving: boolean
  onCancel: () => void
  onConfirm: (codes: string[]) => void
}) {
  const [selected, setSelected] = useState<string[]>(() =>
    products.map((product) => product.code),
  )
  const groups = useMemo(() => {
    const names = Array.from(new Set(products.map((product) => product.group)))
    // Em ordem alfabética dentro do grupo: a lista se lê de cima a baixo
    return names.map((name) => ({
      name,
      products: products
        .filter((product) => product.group === name)
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    }))
  }, [products])

  const toggle = (codes: string[], checked: boolean) =>
    setSelected((current) =>
      checked
        ? Array.from(new Set([...current, ...codes]))
        : current.filter((code) => !codes.includes(code)),
    )

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onCancel()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Produtos do setor {sectorName}</DialogTitle>
          <DialogDescription>
            Estes são os produtos que o sistema sugere para este setor.
            Desmarque o que a sua empresa não vende: só os marcados entram no
            cadastro, todos com o preço inicial de R$ 100,00 para você ajustar.
            Esta lista aparece só agora, na primeira vez que o setor é ativado.
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="flex max-h-[60vh] flex-col gap-5 overflow-y-auto">
          {groups.map((group) => {
            const codes = group.products.map((product) => product.code)
            const marked = codes.filter((code) => selected.includes(code))
            return (
              <fieldset key={group.name} className="space-y-1.5">
                <legend className="w-full">
                  <label className="flex cursor-pointer items-center gap-2 border-b border-gray-200 pb-2 text-sm font-semibold text-gray-800">
                    <Checkbox
                      checked={
                        marked.length === codes.length
                          ? true
                          : marked.length
                            ? 'indeterminate'
                            : false
                      }
                      onCheckedChange={(value) => toggle(codes, value === true)}
                    />
                    <span>{group.name}</span>
                    <span className="ml-auto text-xs font-normal text-gray">
                      {marked.length} de {codes.length}
                    </span>
                  </label>
                </legend>
                {/* Numa coluna só, de cima a baixo, com a unidade junto do
                    nome e a caixa alinhada à do grupo (12/12/2026: a unidade
                    solta no meio da janela e as duas colunas deixavam a lista
                    bagunçada) */}
                <div className="flex flex-col">
                  {group.products.map((product) => (
                    <label
                      key={product.code}
                      className="flex cursor-pointer items-center gap-2 py-1 text-sm"
                    >
                      <Checkbox
                        checked={selected.includes(product.code)}
                        onCheckedChange={(value) =>
                          toggle([product.code], value === true)
                        }
                      />
                      <span className="min-w-0 truncate">{product.name}</span>
                      <span className="shrink-0 text-xs text-gray">
                        {product.unit}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )
          })}
        </DialogBody>

        <DialogFooter>
          <Button
            type="button"
            variant="neutralGhost"
            onClick={onCancel}
            disabled={saving}
          >
            Agora não
          </Button>
          <Button
            type="button"
            onClick={() => onConfirm(selected)}
            disabled={saving}
          >
            {selected.length
              ? `Ativar com ${selected.length} produtos`
              : 'Ativar sem produtos'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function InactivateSectorDialog({
  sectorName,
  impact,
  saving,
  onCancel,
  onConfirm,
}: {
  sectorName: string
  impact: InactivationImpact
  saving: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onCancel()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Inativar o setor {sectorName}?</DialogTitle>
          <DialogDescription>
            O que foi vendido não muda. Daqui para a frente:
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <ul className="list-disc space-y-2 pl-5 text-sm text-gray-700">
            {impact.ownProducts > 0 && (
              <li>
                {impact.ownProducts} produtos deste setor ficam inativos. Se o
                setor for ativado de novo, eles continuam inativos: reative em
                Produtos os que quiser.
              </li>
            )}
            {impact.passingProducts > 0 && (
              <li>
                {impact.passingProducts} produtos de outros setores passam por
                este: eles continuam ativos e só perdem esta etapa.
              </li>
            )}
          </ul>
        </DialogBody>
        <DialogFooter>
          <Button
            type="button"
            variant="neutralGhost"
            onClick={onCancel}
            disabled={saving}
          >
            Cancelar
          </Button>
          <Button type="button" onClick={onConfirm} disabled={saving}>
            Inativar setor
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
