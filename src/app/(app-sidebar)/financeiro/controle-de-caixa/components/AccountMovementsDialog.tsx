'use client'

// Os lançamentos de uma conta num período (30/12/2026). A conta sem controle
// de caixa não tem caixa do dia, e o que entrava e saía dela não aparecia em
// lista nenhuma: só o saldo mudava. É uma consulta, no mesmo desenho da lista
// do caixa do dia; nenhum cálculo sai daqui. A transferência entre contas
// aparece aqui com o estorno (só para o administrador).

import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'

// UI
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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'

// Components
import { MovementSection } from './CashDayDetail'
import { EntriesExitsHint } from './EntriesExitsHint'

// Actions
import { getAccountMovements } from '@/actions/cash-accounts'

// Types
import { accountKindLabel, type BankAccount, type Movement } from '../types'

// Utils
import { cn, formatCurrencyToBrl } from '@/lib/utils'
import { todayLocalIso } from '@/lib/formatDate'

const money = (value: number) => formatCurrencyToBrl(value)

export function AccountMovementsDialog({
  account,
  onOpenChange,
  onReverse,
}: {
  account?: BankAccount
  onOpenChange: (open: boolean) => void
  // Estornar a transferência entre contas: só o administrador
  onReverse?: (movement: Movement) => void
}) {
  const today = todayLocalIso()
  const [from, setFrom] = useState(`${today.slice(0, 8)}01`)
  const [to, setTo] = useState(today)

  // Cada conta abre no mês atual
  useEffect(() => {
    if (account) {
      setFrom(`${today.slice(0, 8)}01`)
      setTo(today)
    }
  }, [account, today])

  const validRange = !!from && !!to && from <= to
  const { data, isLoading } = useQuery({
    enabled: !!account && validRange,
    queryKey: ['account-movements', account?.id, from, to],
    queryFn: () => getAccountMovements(account!.id, from, to),
  })
  const view = data?.success ? data.data : null

  if (!account) return null

  const summary = [
    ['Entradas no período', view?.entries ?? 0],
    ['Saídas no período', -(view?.exits ?? 0)],
    ['Saldo de hoje', view?.balance ?? account.balance],
  ] as const

  return (
    <Dialog open={!!account} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[760px]">
        <DialogHeader>
          <DialogTitle>{account.name} · Lançamentos</DialogTitle>
          <DialogDescription>
            {accountKindLabel[account.kind]} · o que entrou e o que saiu da
            conta no período
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-6">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="account-movements-from">De</Label>
              <Input
                id="account-movements-from"
                type="date"
                value={from}
                max={to}
                onChange={(event) => setFrom(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="account-movements-to">Até</Label>
              <Input
                id="account-movements-to"
                type="date"
                value={to}
                min={from}
                onChange={(event) => setTo(event.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {summary.map(([label, value]) => (
              <div
                key={label}
                className={cn(
                  'rounded-lg border border-gray-200 p-3',
                  label === 'Saldo de hoje' && 'border-brand-200 bg-brand-50',
                )}
              >
                <p className="flex items-center gap-1 text-xs text-gray">
                  {label}
                  {label === 'Entradas no período' && <EntriesExitsHint />}
                </p>
                <p
                  className={cn(
                    'font-semibold',
                    value < 0 ? 'text-error-600' : 'text-gray-900',
                  )}
                >
                  {money(value)}
                </p>
              </div>
            ))}
          </div>

          {!validRange ? (
            <p className="text-sm text-gray">
              Escolha a data inicial e a final do período.
            </p>
          ) : isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : data && !data.success ? (
            <p className="text-sm text-error-700">{data.message}</p>
          ) : (
            <>
              <MovementSection
                title="Lançamentos do período"
                hint="do mais novo ao mais antigo"
                items={view?.movements ?? []}
                showDate
                onReverse={onReverse}
              />
              {view?.truncated && (
                <p className="text-sm text-gray">
                  O período tem mais lançamentos do que os mostrados. Escolha um
                  período menor para ver os mais antigos.
                </p>
              )}
            </>
          )}
        </DialogBody>
        <DialogFooter>
          <Button type="button" onClick={() => onOpenChange(false)}>
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
