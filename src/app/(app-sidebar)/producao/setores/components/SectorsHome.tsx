'use client'

// Produção › Setores (LITE; área 9 §4.16, 26/11/2026): um cartão por setor
// de produção, com os trabalhos abertos nele. Cada cartão abre a tela do
// setor. A Agenda de entrega continua sendo a visão de todos os trabalhos.

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'

import { ReleaseNotesBell } from '@/components/common/ReleaseNotes/ReleaseNotesBell'
import { SectorIcon } from '@/components/common/SectorIcon'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useSector } from '@/hooks/queries/useSector'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { FEATURES } from '@/consts/features'
import { cn } from '@/lib/utils'
import { DELIVERY_STAGE_NAMES, WORK_QUERY, fetchWork } from '../work'

export function SectorsHome() {
  // No PRO e no ELITE, o produto com composição vira tarefa no gerenciador
  const { hasFeature } = usePlanFeatures()
  const withManager =
    hasFeature(FEATURES.PRODUCTION.SECTOR_BOARD) ||
    hasFeature(FEATURES.PRODUCTION.PRODUCTION_MANAGER)
  const { data: sectors, isLoading: loadingSectors } = useSector({
    isProductionStage: true,
  })
  const { data: work, isLoading: loadingWork } = useQuery({
    queryKey: [WORK_QUERY, 'counts'],
    queryFn: () => fetchWork({ view: 'open' }),
  })

  // Só os setores dos gerenciadores a que a pessoa tem acesso (26/12/2026;
  // Configurações › Gerenciadores de produção); sem a lista do servidor,
  // todos
  const allowed = work?.allowed ?? null
  const list = (sectors ?? []).filter(
    (sector) =>
      sector.isActive &&
      !DELIVERY_STAGE_NAMES.includes(sector.name) &&
      (!allowed || allowed.includes(sector.id)),
  )

  return (
    <div className="space-y-5">
      {loadingSectors ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-[48px] rounded-xl" />
          ))}
        </div>
      ) : list.length ? (
        <>
          {/* Como o legado abre a produção (Maicol, 26/12/2026): sem título em cima, para a faixa subir e sobrar espaço; uma faixa com um cartão por setor, o ícone grande, a contagem de tarefas em destaque e o nome (sem maiúsculas: o desenho novo não usa caixa alta) */}
          <div className="flex items-start gap-3">
            <h1 className="sr-only">Setores</h1>
            <div className="flex min-w-0 flex-1 flex-wrap overflow-hidden rounded-xl border border-gray-200 bg-white">
              {list.map((sector) => {
                const open = work?.counts?.[sector.id] ?? 0
                return (
                  <Link
                    key={sector.id}
                    href={`/producao/setores/${sector.id}`}
                    className="group -mb-px -mr-px flex min-w-[160px] flex-1 items-center gap-3 border-b border-r border-gray-200 px-4 py-4 transition hover:bg-gray-50"
                  >
                    <SectorIcon
                      name={sector.name}
                      icon={sector.icon}
                      sectorId={sector.id}
                      size="lg"
                    />
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-xs text-gray">
                        {loadingWork ? (
                          <Skeleton className="h-4 w-6" />
                        ) : (
                          <span
                            className={cn(
                              'min-w-5 rounded px-1 text-center text-xs font-semibold',
                              open
                                ? 'bg-error-500 text-white'
                                : 'bg-gray-200 text-gray-700',
                            )}
                          >
                            {open}
                          </span>
                        )}
                        {open === 1 ? 'Tarefa' : 'Tarefas'}
                      </p>
                      <p className="truncate text-base font-semibold text-gray-800 group-hover:text-brand-700">
                        {work?.names?.[sector.id] || sector.name}
                      </p>
                    </div>
                  </Link>
                )
              })}
            </div>
            <ReleaseNotesBell />
          </div>
          {/* No PRO e no ELITE, o aviso que estava no subtítulo */}
          {withManager && (
            <p className="text-xs text-gray">
              Aqui ficam os trabalhos dos produtos sem composição aprovada. Os
              que têm composição ficam no Gerenciador de produção.
            </p>
          )}
        </>
      ) : (
        <Card>
          <CardContent className="p-6 text-sm text-gray">
            Nenhum setor de produção ativo. Marque os setores em Configurações ›
            Setores.
          </CardContent>
        </Card>
      )}
    </div>
  )
}
