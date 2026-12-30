'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn, formatCurrencyToBrl } from '@/lib/utils'
import { formatDateOnly, formatToLocaleDate } from '@/lib/formatDate'

import { getDashboardSuspicious, reviewSuspicious } from '@/actions/dashboard'
import type { SuspiciousAlert, SuspiciousAnswered } from '@/actions/dashboard'

// A pergunta de cada aviso. Cada uma descreve algo que a tela deixa fazer.
// Vai em `label` para o extrator de traduções achar (como em Attention.tsx)
function questionOf(alert: SuspiciousAlert): { label: string } {
  const who = alert.userName || 'esta pessoa'
  const date = alert.date ? formatDateOnly(alert.date) : ''
  const payable = alert.side === 'payable'
  switch (alert.kind) {
    case 'old_date':
      if (payable)
        return {
          label: `É normal ${who} lançar uma conta a pagar com data de ${date}?`,
        }
      return {
        label: `É normal ${who} lançar uma conta a receber com data de ${date}?`,
      }
    case 'far_date':
      if (payable)
        return {
          label: `É normal ${who} lançar uma conta a pagar para ${date}?`,
        }
      return {
        label: `É normal ${who} lançar uma conta a receber para ${date}?`,
      }
    case 'payment_date':
      if (payable)
        return {
          label: `É normal ${who} dar baixa em um pagamento com data de ${date}?`,
        }
      return {
        label: `É normal ${who} dar baixa em um recebimento com data de ${date}?`,
      }
    case 'new_supplier_paid':
      return {
        label: `É normal ${who} pagar um fornecedor no mesmo dia em que ele foi cadastrado?`,
      }
    case 'same_day_cash':
      return {
        label: `É normal ${who} lançar uma despesa e pagar em dinheiro no mesmo dia?`,
      }
    case 'undo_payment':
      if (payable)
        return { label: `É normal ${who} desfazer a baixa de um pagamento?` }
      return { label: `É normal ${who} desfazer a baixa de um recebimento?` }
    case 'canceled_after_paid':
      if (payable)
        return {
          label: `É normal ${who} cancelar uma conta a pagar que já tinha pagamento?`,
        }
      return {
        label: `É normal ${who} cancelar uma conta a receber que já tinha recebimento?`,
      }
    case 'transfer_reversed':
      return {
        label: `É normal ${who} estornar uma transferência entre contas?`,
      }
    default:
      return { label: alert.kind }
  }
}

const timeOf = (instant: string) =>
  new Date(instant).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Sao_Paulo',
  })

function Row({
  alert,
  busy,
  onAnswer,
}: {
  alert: SuspiciousAlert | SuspiciousAnswered
  busy?: boolean
  onAnswer?: (verdict: 'NORMAL' | 'NOT_NORMAL') => void
}) {
  const answered = 'verdict' in alert ? alert : null
  const detail = [
    alert.description,
    alert.partyName,
    formatCurrencyToBrl(alert.amount),
  ]
    .filter(Boolean)
    .join(' · ')
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
      <div className="min-w-0 flex-1 basis-80">
        <p className="text-sm font-medium text-gray-900">
          {questionOf(alert).label}
        </p>
        <p className="text-xs text-gray">
          {formatToLocaleDate(alert.at)} às {timeOf(alert.at)} · {detail}
        </p>
        {answered && (
          <p className="text-xs text-gray">
            Respondido por {answered.reviewedByName || 'administrador'} em{' '}
            {formatToLocaleDate(answered.reviewedAt)}
          </p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {answered ? (
          <Badge
            variant={
              answered.verdict === 'NORMAL' ? 'neutralLight' : 'errorLight'
            }
          >
            {answered.verdict === 'NORMAL' ? 'É normal' : 'Não é normal'}
          </Badge>
        ) : (
          <>
            <Button
              size="sm"
              variant="neutralOutline"
              disabled={busy}
              onClick={() => onAnswer?.('NORMAL')}
            >
              É normal
            </Button>
            <Button
              size="sm"
              variant="errorOutline"
              disabled={busy}
              onClick={() => onAnswer?.('NOT_NORMAL')}
            >
              Não é normal
            </Button>
          </>
        )}
      </div>
    </li>
  )
}

/**
 * "Ações para conferir" (Maicol, 24/12/2026): o que fugiu do comum no
 * financeiro, com quem fez, dia e hora, em forma de pergunta. Só o
 * administrador vê; só avisa, nada é bloqueado. Sem aviso nem resposta
 * guardada, o quadro não aparece.
 */
export function SuspiciousActions({ className }: { className?: string }) {
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<'open' | 'answered'>('open')
  const [busyKey, setBusyKey] = useState<string | null>(null)
  const { data } = useQuery({
    queryKey: ['dashboard-suspicious'],
    queryFn: () => getDashboardSuspicious(),
  })

  if (!data || (!data.open.length && !data.answered.length)) return null

  const answer = async (key: string, verdict: 'NORMAL' | 'NOT_NORMAL') => {
    setBusyKey(key)
    const result = await reviewSuspicious(key, verdict)
    setBusyKey(null)
    if (!result.ok) {
      toast.error(result.message || 'Não foi possível gravar a resposta')
      return
    }
    queryClient.invalidateQueries({ queryKey: ['dashboard-suspicious'] })
  }

  const rows = tab === 'open' ? data.open : data.answered

  return (
    <Card className={className}>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
        <div>
          <CardTitle>Ações para conferir</CardTitle>
          <p className="text-sm text-gray">
            Lançamentos do financeiro que fugiram do comum nos últimos 60 dias.
            É só um aviso: nada foi bloqueado.
          </p>
        </div>
        <div className="flex items-center gap-1">
          {(['open', 'answered'] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setTab(value)}
              className={cn(
                'rounded-md px-3 py-1.5 text-sm',
                tab === value
                  ? 'bg-gray-100 font-medium text-gray-900'
                  : 'text-gray hover:text-gray-900',
              )}
            >
              {value === 'open'
                ? `A conferir (${data.openCount})`
                : `Respondidas (${data.answered.length})`}
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent className="p-6 pt-0">
        {!rows.length ? (
          <p className="py-4 text-center text-sm text-gray">
            {tab === 'open'
              ? 'Nada para conferir agora.'
              : 'Nenhuma resposta ainda.'}
          </p>
        ) : (
          <ul className="divide-y divide-gray-200">
            {rows.map((alert) => (
              <Row
                key={alert.key}
                alert={alert}
                busy={busyKey === alert.key}
                onAnswer={(verdict) => answer(alert.key, verdict)}
              />
            ))}
          </ul>
        )}
        {tab === 'open' && data.openCount > data.open.length ? (
          <p className="pt-2 text-xs text-gray">
            Mostrando as {data.open.length} mais recentes.
          </p>
        ) : null}
        <p className="pt-3 text-xs text-gray">
          Para ver o lançamento, procure pela descrição no{' '}
          <Link
            href="/financeiro/fluxo-financeiro"
            className="underline hover:text-gray-900"
          >
            Fluxo financeiro
          </Link>
          .
          {/* O estorno de transferência não é um título: fica no caixa do
              dia de cada conta (30/12/2026) */}
          {rows.some((row) => row.kind === 'transfer_reversed') ? (
            <>
              {' '}
              O estorno de transferência fica em{' '}
              <Link
                href="/financeiro/controle-de-caixa"
                className="underline hover:text-gray-900"
              >
                Controle de caixa
              </Link>
              .
            </>
          ) : null}
        </p>
      </CardContent>
    </Card>
  )
}
