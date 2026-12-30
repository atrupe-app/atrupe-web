'use client'

// O limite de crédito usado e as compras dos últimos doze meses do cliente
// (25/12/2026), na aba Financeiro do cadastro. O limite vem da mesma
// conferência do orçamento; as compras, do gráfico de evolução do relatório
// de vendas, filtrado pelo cliente: o mesmo assunto, o mesmo desenho

import { useMemo } from 'react'

// Components
import { PermissionGate } from '@/components/common/PermissionGate'
import { SalesEvolutionChart } from '@/app/(app-sidebar)/relatorios/vendas/components/SalesEvolutionChart'

// UI
import { Card } from '@/components/ui/card'

// Actions
import { getItem } from '@/actions/_cruds'

// Types
import type { QuotationCredit } from '@/hooks/queries/useQuotationCredit'

// Libs
import { cn, formatCurrencyToBrl } from '@/lib/utils'
import { formatDateToISO } from '@/lib/formatDate'

// Third-party
import { useQuery } from '@tanstack/react-query'

export function ClientPurchases({ clientId }: { clientId: string }) {
  const { data: credit } = useQuery({
    queryKey: ['client-credit', clientId],
    queryFn: async () => {
      const result = await getItem({
        route: `/sale/quotation/client-credit/${clientId}`,
      })
      return result.success ? ((result.data ?? null) as QuotationCredit) : null
    },
    staleTime: 30_000,
  })

  // Do primeiro dia de onze meses atrás até hoje: doze meses com o atual
  const period = useMemo(() => {
    const today = new Date()
    return {
      clientId,
      startDate: formatDateToISO(
        new Date(today.getFullYear(), today.getMonth() - 11, 1),
      ),
      endDate: formatDateToISO(today),
    }
  }, [clientId])

  const limit = credit?.limit ?? null
  const used = credit?.used ?? 0
  const percent = limit ? Math.min(100, Math.round((used / limit) * 100)) : 0

  return (
    <>
      {limit !== null && limit > 0 && (
        <section className="space-y-3">
          <h3 className="type-body-strong">Limite de crédito</h3>
          <Card className="p-6">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-3 text-sm">
              <span className="text-gray-700">
                Usado{' '}
                <span className="font-semibold text-gray-900">
                  {formatCurrencyToBrl(used)}
                </span>{' '}
                de {formatCurrencyToBrl(limit)}
              </span>
              <span className="text-gray-700">
                Disponível{' '}
                <span className="font-semibold text-gray-900">
                  {formatCurrencyToBrl(Math.max(0, limit - used))}
                </span>
              </span>
            </div>
            <div
              role="img"
              aria-label={`Limite de crédito usado: ${percent}%`}
              className="h-3 w-full overflow-hidden rounded-full bg-gray-200"
            >
              <span
                className={cn(
                  'block h-full rounded-full',
                  used >= limit
                    ? 'bg-error-500'
                    : percent >= 80
                      ? 'bg-warning-500'
                      : 'bg-success-500',
                )}
                style={{ width: `${percent}%` }}
              />
            </div>
          </Card>
        </section>
      )}
      <PermissionGate permissions={['reports:sales:view']}>
        <section className="space-y-3">
          <h3 className="type-body-strong">Compras dos últimos 12 meses</h3>
          <SalesEvolutionChart searchParams={period} />
        </section>
      </PermissionGate>
    </>
  )
}
