'use client'

// A faixa dos gerenciadores de produção, como o legado abre a produção
// (Maicol, 26/12/2026): um cartão por gerenciador, com o ícone do setor, a
// contagem de tarefas em destaque e o nome. A mesma faixa no LITE (Produção ›
// Setores) e no PRO e ELITE (Gerenciador de produção).

import Link from 'next/link'
import { IconAlertTriangle } from '@tabler/icons-react'

import { SectorIcon } from '@/components/common/SectorIcon'
import { Icon } from '@/components/ui/icon'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export type ManagerStripItem = {
  id: string
  href: string
  name: string
  // O setor, de onde vêm o ícone e a cor
  sector: string
  sectorIcon?: string | null
  sectorId?: string
  // Tarefas abertas
  open: number
  // Tarefas com alerta (PRO e ELITE)
  alerts?: number
  // Uma linha discreta sob o nome (o controle de tempo, no ELITE)
  hint?: string
}

export function ManagerStrip({
  items,
  loadingCounts,
}: {
  items: ManagerStripItem[]
  loadingCounts?: boolean
}) {
  return (
    <div className="flex min-w-0 flex-1 flex-wrap overflow-hidden rounded-xl border border-gray-200 bg-white">
      {items.map((item) => (
        <Link
          key={item.id}
          href={item.href}
          className="group -mb-px -mr-px flex min-w-[160px] flex-1 items-center gap-3 border-b border-r border-gray-200 px-4 py-4 transition hover:bg-gray-50"
        >
          <SectorIcon
            name={item.sector}
            icon={item.sectorIcon}
            sectorId={item.sectorId}
            size="lg"
          />
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-xs text-gray">
              {loadingCounts ? (
                <Skeleton className="h-4 w-6" />
              ) : (
                <span
                  className={cn(
                    'min-w-5 rounded px-1 text-center text-xs font-semibold',
                    item.open
                      ? 'bg-error-500 text-white'
                      : 'bg-gray-200 text-gray-700',
                  )}
                >
                  {item.open}
                </span>
              )}
              {item.open === 1 ? 'Tarefa' : 'Tarefas'}
              {!!item.alerts && (
                <span
                  className="flex items-center gap-0.5 font-medium text-error-700"
                  title={
                    item.alerts === 1
                      ? '1 com alerta'
                      : `${item.alerts} com alerta`
                  }
                >
                  <Icon icon={IconAlertTriangle} size="sm" />
                  {item.alerts}
                </span>
              )}
            </p>
            <p className="truncate text-base font-semibold text-gray-800 group-hover:text-brand-700">
              {item.name}
            </p>
            {item.hint && (
              <p className="truncate text-xs text-gray">{item.hint}</p>
            )}
          </div>
        </Link>
      ))}
    </div>
  )
}
