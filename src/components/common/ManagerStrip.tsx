'use client'

// A faixa dos gerenciadores de produção, como o legado abre a produção
// (Maicol, 26/12/2026): um cartão por gerenciador, com o ícone do setor, a
// contagem de tarefas em destaque e o nome. A mesma faixa no LITE (Produção ›
// Setores) e no PRO e ELITE (Gerenciador de produção).

import { useEffect, useRef, useState } from 'react'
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

// A largura que o cartão precisa para o nome do setor aparecer inteiro
const NAME_WIDTH = 190
// O que divide a linha com a faixa (o sino das novidades e o espaço)
const BESIDE = 56

export function ManagerStrip({
  items,
  loadingCounts,
}: {
  items: ManagerStripItem[]
  loadingCounts?: boolean
}) {
  // Quando os cartões não cabem numa linha com o nome inteiro, ficam só o
  // ícone do setor e o número de tarefas (Maicol, 27/12/2026); o nome
  // aparece ao passar o mouse
  const strip = useRef<HTMLDivElement>(null)
  const [compact, setCompact] = useState(false)
  useEffect(() => {
    const element = strip.current
    if (!element) return
    // Mede a linha em que a faixa está (menos o sino ao lado): compacta, a
    // faixa encolhe para o tamanho dos ícones e não serve de medida
    const row = element.parentElement ?? element
    const measure = () =>
      setCompact(
        (row.clientWidth - BESIDE) / Math.max(items.length, 1) < NAME_WIDTH,
      )
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(row)
    return () => observer.disconnect()
  }, [items.length])

  const count = (item: ManagerStripItem) =>
    loadingCounts ? (
      <Skeleton className="h-4 w-6" />
    ) : (
      <span
        className={cn(
          'min-w-5 rounded px-1 text-center text-xs font-semibold',
          item.open ? 'bg-error-500 text-white' : 'bg-gray-200 text-gray-700',
        )}
      >
        {item.open}
      </span>
    )
  const alerts = (item: ManagerStripItem) =>
    !!item.alerts && (
      <span
        className="flex items-center gap-0.5 text-xs font-medium text-error-700"
        title={item.alerts === 1 ? '1 com alerta' : `${item.alerts} com alerta`}
      >
        <Icon icon={IconAlertTriangle} size="sm" />
        {item.alerts}
      </span>
    )

  if (compact)
    return (
      // Os cartões juntos, do tamanho do ícone e do número, e o número no
      // lugar de sempre: no alto, ao lado do ícone
      <div
        ref={strip}
        className="mr-auto flex min-w-0 overflow-hidden rounded-xl border border-gray-200 bg-white"
      >
        {items.map((item) => (
          <Link
            key={item.id}
            href={item.href}
            title={`${item.name}: ${item.open} ${item.open === 1 ? 'tarefa' : 'tarefas'}`}
            aria-label={`${item.name}: ${item.open} ${item.open === 1 ? 'tarefa' : 'tarefas'}`}
            className="-mr-px flex items-start gap-1.5 border-r border-gray-200 px-3 py-2 transition hover:bg-gray-50"
          >
            <SectorIcon
              name={item.sector}
              icon={item.sectorIcon}
              sectorId={item.sectorId}
              size="lg"
            />
            {count(item)}
            {alerts(item)}
          </Link>
        ))}
      </div>
    )

  return (
    <div
      ref={strip}
      className="flex min-w-0 flex-1 flex-wrap overflow-hidden rounded-xl border border-gray-200 bg-white"
    >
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
