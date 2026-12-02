'use client'

// Micrográficos dos cartões do hub "Empresa e sistema" (27/11/2026): o uso
// da cota de usuários e do espaço dos arquivos. Cada um lê o mesmo dado da
// tela do item; sem dado, o cartão fica como era.

import { useQuery } from '@tanstack/react-query'

import { StackMeter } from '@/components/common/charts/micro'
import { getStorageOverview } from '@/actions/production-manager'
import { formatBytes } from '@/lib/utils'

import type { UsersQuotaType } from '@/types/settings/employee'

// O gasto e o livre na mesma barra (27/11/2026): a parte usada na cor do
// alerta (marca, âmbar perto do limite, vermelho no limite) e o livre em
// cinza; embaixo, os dois valores, cada um do seu lado
function Usage({
  used,
  limit,
  usedText,
  freeText,
}: {
  used: number
  limit: number
  usedText: string
  freeText: string
}) {
  const share = Math.round((used / limit) * 100)
  const tone = share >= 100 ? 'error' : share >= 80 ? 'warning' : 'brand'
  const dot = {
    brand: 'bg-brand-500',
    warning: 'bg-warning-500',
    error: 'bg-error-500',
  }[tone]
  const label = `${usedText}, ${freeText}`
  return (
    <div className="space-y-1.5" title={label}>
      <StackMeter
        segments={[{ value: used, tone, label: usedText }]}
        max={limit}
        label={label}
      />
      <div className="flex justify-between gap-2 text-xs text-gray-600 tabular-nums">
        <span className="inline-flex items-center gap-1.5">
          {used > 0 && (
            <span aria-hidden className={`size-2 rounded-full ${dot}`} />
          )}
          {usedText}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="size-2 rounded-full bg-gray-200" />
          {freeText}
        </span>
      </div>
    </div>
  )
}

// Usuários com acesso contra o limite do plano (já com os adicionais)
export function UsersUsage({ quota }: { quota?: UsersQuotaType }) {
  if (!quota || quota.limit === null || quota.limit <= 0) return null
  const free = Math.max(quota.limit - quota.used, 0)
  return (
    <Usage
      used={quota.used}
      limit={quota.limit}
      usedText={`${quota.used} em uso`}
      freeText={`${free} ${free === 1 ? 'livre' : 'livres'}`}
    />
  )
}

// O espaço ocupado pelos arquivos contra o do plano
export function StorageUsage() {
  const { data } = useQuery({
    queryKey: ['company-storage'],
    queryFn: () => getStorageOverview(),
    staleTime: 60_000,
  })
  const storage = data?.data?.storage
  if (!storage?.quotaBytes || storage.quotaBytes <= 0) return null
  const { usedBytes, quotaBytes } = storage
  return (
    <Usage
      used={usedBytes}
      limit={quotaBytes}
      usedText={
        usedBytes > 0 ? `${formatBytes(usedBytes)} usados` : 'Nada usado'
      }
      freeText={`${formatBytes(Math.max(quotaBytes - usedBytes, 0))} livres`}
    />
  )
}
