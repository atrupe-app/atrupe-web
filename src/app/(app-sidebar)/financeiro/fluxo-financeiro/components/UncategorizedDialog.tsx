'use client'

// Lançamentos sem categoria (área 11 §8.3, AF-4; Maicol, 28/11/2026): a
// lista do que está sem natureza, a pagar e a receber, com a categoria que
// o histórico da empresa indica para cada um. Os de confiança alta já vêm
// marcados; a pessoa confere e aplica todos de uma vez. O que não tem
// sugestão fica na lista para ser classificado no próprio lançamento.

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useQuery, useQueryClient } from '@tanstack/react-query'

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
import { Skeleton } from '@/components/ui/skeleton'

import {
  applyCategories,
  getUncategorizedEntries,
  type UncategorizedEntry,
} from '@/actions/category-suggestion'
import { formatCurrencyToBrl } from '@/lib/utils'

const day = (value: string) => {
  const [year, month, date] = value.slice(0, 10).split('-')
  return `${date}/${month}/${year}`
}

const keyOf = (entry: UncategorizedEntry) => `${entry.type}:${entry.id}`

export function UncategorizedDialog({
  open,
  onOpenChange,
  onDone,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onDone: () => void
}) {
  const queryClient = useQueryClient()
  const { data, isLoading } = useQuery({
    enabled: open,
    queryKey: ['uncategorized-entries'],
    queryFn: () => getUncategorizedEntries(),
  })
  const entries = data?.data ?? []
  const [checked, setChecked] = useState<Set<string>>(new Set())
  const [saving, setSaving] = useState(false)

  // Os de confiança alta já vêm marcados
  useEffect(() => {
    setChecked(
      new Set(
        (data?.data ?? [])
          .filter((entry) => entry.suggestion && entry.confidence === 'HIGH')
          .map(keyOf),
      ),
    )
  }, [data])

  const toggle = (key: string) =>
    setChecked((current) => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  const apply = async () => {
    const items = entries
      .filter((entry) => entry.suggestion && checked.has(keyOf(entry)))
      .map((entry) => ({
        type: entry.type,
        id: entry.id,
        natureId: entry.suggestion!.natureId,
        subCategoryId: entry.suggestion!.subCategoryId,
      }))
    if (!items.length) return
    setSaving(true)
    const res = await applyCategories(items)
    setSaving(false)
    if (!res.success) return toast.error(res.message)
    toast.success(
      res.applied === 1
        ? '1 lançamento classificado'
        : `${res.applied} lançamentos classificados`,
    )
    queryClient.invalidateQueries({ queryKey: ['uncategorized-entries'] })
    onDone()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Lançamentos sem categoria</DialogTitle>
          <DialogDescription>
            A categoria sugerida vem dos lançamentos parecidos que a empresa já
            classificou. Confira os marcados e aplique de uma vez.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="max-h-[60vh] overflow-y-auto">
          {isLoading ? (
            <Skeleton className="h-40 w-full" />
          ) : !entries.length ? (
            // O vazio diz para que a janela serve (relatório do START,
            // 02/12/2026: não estava claro)
            <div className="space-y-1 text-sm text-gray">
              <p className="font-medium text-gray-900">
                Nenhum lançamento sem categoria.
              </p>
              <p>
                Quando uma receita ou despesa ficar sem categoria, ela aparece
                aqui com a categoria que os lançamentos parecidos da empresa
                indicam. Você confere as marcadas e aplica todas de uma vez.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {entries.map((entry) => {
                const key = keyOf(entry)
                return (
                  <li key={key} className="flex items-start gap-3 py-3">
                    <Checkbox
                      className="mt-1"
                      aria-label="Aplicar a sugestão"
                      checked={checked.has(key)}
                      disabled={!entry.suggestion}
                      onCheckedChange={() => toggle(key)}
                    />
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="font-medium text-gray-900">
                        {entry.description || 'Sem descrição'}
                      </p>
                      <p className="text-xs text-gray">
                        {entry.type === 'payable' ? 'A pagar' : 'A receber'} ·{' '}
                        {day(entry.date)}
                        {entry.party ? ` · ${entry.party}` : ''}
                      </p>
                      <p className="mt-1 text-xs text-gray-700">
                        {entry.suggestion ? (
                          <>
                            Sugestão:{' '}
                            <span className="font-medium">
                              {[
                                entry.suggestion.natureName,
                                entry.suggestion.subCategoryName,
                              ]
                                .filter(Boolean)
                                .join(' › ')}
                            </span>{' '}
                            ({entry.similar} parecidos)
                          </>
                        ) : (
                          <>Sem sugestão: classifique no lançamento.</>
                        )}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm tabular-nums text-gray-900">
                      {formatCurrencyToBrl(entry.amount ?? 0)}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
          {(data?.total ?? 0) > entries.length && (
            <p className="pt-3 text-xs text-gray">
              Mostrando os {entries.length} mais recentes de {data?.total}.
            </p>
          )}
        </DialogBody>
        <DialogFooter>
          <Button
            type="button"
            variant="neutralOutline"
            onClick={() => onOpenChange(false)}
          >
            Fechar
          </Button>
          <Button
            type="button"
            isLoading={saving}
            disabled={!checked.size}
            onClick={apply}
          >
            Aplicar as {checked.size} marcadas
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
