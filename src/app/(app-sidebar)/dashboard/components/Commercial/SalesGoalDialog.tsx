'use client'

import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

import { updateSalesGoals } from '@/actions/dashboard'
import type { SalesGoalSeller } from '@/actions/dashboard'

import { formatCurrencyToBrl } from '@/lib/utils'

import { monthLabel } from './month-label'

// Os valores vão e voltam em centavos, como no resto do sistema (o
// formatMoney divide por 100). Antes, o digitado ia em reais e se somava à
// base em centavos: R$ 500.000 + R$ 150.000 apareciam como R$ 6.500
// (relatório do START, 02/12/2026)
const toText = (cents: number | null) =>
  cents
    ? (cents / 100).toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    : ''

// Digita-se só número: os dois últimos são os centavos
const toCents = (text: string) => Number(text.replace(/[^0-9]/g, '') || 0)

const mask = (text: string) => toText(toCents(text))

interface SalesGoalDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  sellers: SalesGoalSeller[]
}

/**
 * A meta mensal de cada vendedor (Maicol, 01/12/2026). Em branco, a base é o
 * resultado do próprio vendedor. A meta da empresa é a soma.
 */
export function SalesGoalDialog({
  open,
  onOpenChange,
  sellers,
}: SalesGoalDialogProps) {
  const queryClient = useQueryClient()
  const [values, setValues] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setValues(
      Object.fromEntries(
        sellers.map((seller) => [
          seller.employeeId,
          toText(seller.definedGoal),
        ]),
      ),
    )
  }, [open, sellers])

  const total = sellers.reduce(
    (sum, seller) =>
      sum +
      (toCents(values[seller.employeeId] ?? '') ||
        (seller.source !== 'DEFINED' ? (seller.goal ?? 0) : 0)),
    0,
  )

  async function save() {
    setSaving(true)
    const res = await updateSalesGoals(
      sellers.map((seller) => ({
        employeeId: seller.employeeId,
        value: toCents(values[seller.employeeId] ?? '') || null,
      })),
    )
    setSaving(false)
    if (!res.ok) {
      toast.error(res.message)
      return
    }
    toast.success('Metas de vendas salvas')
    queryClient.invalidateQueries({ queryKey: ['dashboard-sales-goal'] })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Metas de vendas</DialogTitle>
          <DialogDescription>
            A meta é por mês, de cada vendedor. Em branco, vale o resultado do
            próprio vendedor: o do mês anterior e, depois, o do melhor mês. A
            meta da empresa é a soma.
          </DialogDescription>
        </DialogHeader>

        {/* Sem o DialogBody, nomes e total encostavam na borda da janela
            (Maicol, 07/12/2026) */}
        <DialogBody className="space-y-4">
          <div className="space-y-3">
            {sellers.map((seller) => (
              <div
                key={seller.employeeId}
                className="flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-gray-900">
                    {seller.name}
                  </p>
                  <p className="text-xs text-gray">
                    {seller.source === 'DEFINED' || seller.goal == null ? (
                      <>Sem resultado anterior para servir de base</>
                    ) : (
                      <>
                        Base pelo resultado: {formatCurrencyToBrl(seller.goal)}
                        {seller.baseMonth
                          ? ` (${monthLabel(seller.baseMonth)})`
                          : ''}
                      </>
                    )}
                  </p>
                </div>
                <Input
                  className="w-[170px] max-sm:w-full"
                  inputMode="numeric"
                  placeholder="Sem meta definida"
                  startAdornment={<span className="text-sm text-gray">R$</span>}
                  value={values[seller.employeeId] ?? ''}
                  onChange={(event) =>
                    setValues((previous) => ({
                      ...previous,
                      [seller.employeeId]: mask(event.target.value),
                    }))
                  }
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between border-t border-gray-200 pt-3 text-sm">
            <span className="text-gray">Meta da empresa no mês</span>
            <span className="font-medium text-gray-900">
              {formatCurrencyToBrl(total)}
            </span>
          </div>
        </DialogBody>

        <DialogFooter>
          <Button
            type="button"
            variant="neutralOutline"
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button type="button" onClick={save} disabled={saving}>
            Salvar metas
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
