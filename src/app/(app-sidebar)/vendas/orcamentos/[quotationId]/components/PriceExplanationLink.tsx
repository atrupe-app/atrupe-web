'use client'

// Explicar o preço (IA-4; Maicol, 28/11/2026): um recurso complementar, por
// isso fica num link pequeno no item montado pela composição. Compara este
// item com a última venda aprovada do mesmo produto e diz de onde vem a
// diferença: o custo de um recurso mudou, a quantidade mudou, uma linha
// entrou ou saiu. A conta é do sistema; nenhum valor vem de modelo de IA.

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'

import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { getItem } from '@/actions/_cruds'
import { formatCurrencyToBrl } from '@/lib/utils'

type Change = {
  stage: string
  resource: string
  reason: 'UNIT_COST' | 'QUANTITY' | 'ADDED' | 'REMOVED' | 'OTHER'
  delta?: number
  unit: string
  unitCostFrom?: number | null
  unitCostTo?: number | null
  quantityFrom: number | null
  quantityTo: number | null
}

type Result = {
  previous?: {
    quotationNumber: number | null
    approvedAt: string | null
    client: string | null
  }
  explanation: {
    from?: number
    to?: number
    diff?: number
    changes: Change[]
    remainder?: number
  } | null
}

const number = (value: number | null) =>
  (value ?? 0).toLocaleString('pt-BR', { maximumFractionDigits: 3 })

const day = (value?: string | null) => {
  if (!value) return ''
  const [year, month, date] = value.slice(0, 10).split('-')
  return `${date}/${month}/${year}`
}

function Reason({ change }: { change: Change }) {
  const money = (value?: number | null) =>
    typeof value === 'number' ? formatCurrencyToBrl(value) : null
  if (change.reason === 'ADDED') return <>entrou na composição</>
  if (change.reason === 'REMOVED') return <>saiu da composição</>
  if (change.reason === 'QUANTITY')
    return (
      <>
        a quantidade foi de {number(change.quantityFrom)} para{' '}
        {number(change.quantityTo)} {change.unit}
      </>
    )
  if (change.reason === 'UNIT_COST' && money(change.unitCostFrom))
    return (
      <>
        o custo foi de {money(change.unitCostFrom)} para{' '}
        {money(change.unitCostTo)}
      </>
    )
  if (change.reason === 'UNIT_COST') return <>o custo mudou</>
  return <>o valor desta linha mudou</>
}

export function PriceExplanationLink({ itemId }: { itemId: string }) {
  const [open, setOpen] = useState(false)
  const { data, isLoading } = useQuery({
    enabled: open,
    queryKey: ['price-explanation', itemId],
    queryFn: async () => {
      const res = await getItem({
        route: `/sale/quotation/item/${itemId}/price-explanation`,
      })
      return res.success ? (res.data as Result) : { explanation: null }
    },
  })
  const explanation = data?.explanation ?? null
  const previous = data?.previous

  return (
    <>
      <button
        type="button"
        className="text-xs text-gray underline hover:text-gray-700"
        onClick={() => setOpen(true)}
      >
        Por que este preço?
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Por que este preço?</DialogTitle>
            <DialogDescription>
              A comparação com a última venda aprovada do mesmo produto.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-3 text-sm">
            {isLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : !explanation ? (
              <p className="text-gray">
                Não há venda anterior deste produto para comparar.
              </p>
            ) : (
              <>
                <p className="text-gray-700">
                  Venda anterior: orçamento {previous?.quotationNumber ?? '-'}
                  {previous?.client ? `, ${previous.client}` : ''}
                  {previous?.approvedAt
                    ? `, em ${day(previous.approvedAt)}`
                    : ''}
                  .
                </p>
                {typeof explanation.diff === 'number' && (
                  <p className="font-medium text-gray-900">
                    {explanation.diff === 0
                      ? 'O valor é o mesmo.'
                      : `${explanation.diff > 0 ? 'Subiu' : 'Baixou'} ${formatCurrencyToBrl(Math.abs(explanation.diff))}: de ${formatCurrencyToBrl(explanation.from)} para ${formatCurrencyToBrl(explanation.to)}.`}
                  </p>
                )}
                {Array.isArray(explanation.changes) &&
                explanation.changes.length ? (
                  <ul className="list-disc space-y-1 pl-5 text-gray-800">
                    {explanation.changes.slice(0, 8).map((change, index) => (
                      <li key={index}>
                        <span className="font-medium">{change.resource}</span>
                        {change.stage ? ` (${change.stage})` : ''}:{' '}
                        <Reason change={change} />
                        {typeof change.delta === 'number'
                          ? ` · ${change.delta > 0 ? '+' : '−'} ${formatCurrencyToBrl(Math.abs(change.delta))}`
                          : ''}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-gray-700">
                    A composição é a mesma nas duas vendas.
                  </p>
                )}
                {typeof explanation.remainder === 'number' &&
                  explanation.remainder !== 0 && (
                    <p className="text-xs text-gray">
                      O restante (
                      {formatCurrencyToBrl(Math.abs(explanation.remainder))})
                      vem de margem, desconto ou ajuste do valor no item.
                    </p>
                  )}
              </>
            )}
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  )
}
