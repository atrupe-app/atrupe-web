'use client'

// A Agenda de entrega em quadro (PCP-9; Maicol, 28/11/2026): a mesma agenda,
// vista como kanban, para quem prefere ver assim. Cada coluna é o setor em
// que o trabalho está agora (a primeira etapa ainda aberta); a última é
// "Pronto para entregar". O cartão mostra o cliente, a ordem, a data da
// entrega e os avisos de gestão à vista: atrasado e com pendência. A etapa
// é trocada pelo mesmo menu do ícone da lista, e o cartão muda de coluna.

import Link from 'next/link'
import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'

// UI
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { TooltipProvider } from '@/components/ui/tooltip'

// Components
import { ActionButton } from '@/components/common/ActionButton'
import { StageStatusDropdown } from './DeliveryScheduleTable/Stages/StageStatus'

// Actions
import { getDataOld } from '@/actions/_cruds'

// Consts
import { sectorIcons } from '@/consts/sectors'
import { stageStatus } from '@/consts/deliverySchedule'
import { FEATURES } from '@/consts/features'

// Hooks
import { usePlanFeatures } from '@/hooks/usePlanFeatures'

// Utils
import { cn, truncateString } from '@/lib/utils'

// Icons
import { IconQuestionMark } from '@tabler/icons-react'

// Types
import type { SearchParamsType } from '@/types/coreTypes'
import type {
  DeliveryScheduleType,
  ListDeliveryScheduleDataType,
} from '@/types/production/deliverySchedule'

const CLOSED = ['DONE', 'CANCELED']
const READY = '__pronto'

const day = (value: string) => {
  const [year, month, date] = value.slice(0, 10).split('-')
  return `${date}/${month}/${year}`
}

type Card = {
  delivery: DeliveryScheduleType
  date: string
  late: boolean
  // A etapa em que o trabalho está; nula quando todas fecharam
  stage: DeliveryScheduleType['productionStages'][number] | null
  done: number
  total: number
}

export function DeliveryBoard({ searchParams }: SearchParamsType) {
  const { hasFeature } = usePlanFeatures()
  const canChangeStageStatus = hasFeature(
    FEATURES.PRODUCTS.DELIVERY_STAGE_STATUS_CHANGE,
  )
  // O quadro mostra o que está em andamento, de uma vez (até 200 ordens).
  // "ver" só escolhe entre lista e quadro na tela: vai vazio para não seguir
  // à API, que recusa o parâmetro que não conhece e devolve a agenda vazia
  const filters = {
    ...searchParams,
    ver: '',
    status: '',
    page: '1',
    limit: '200',
  }
  const { data, isLoading } = useQuery({
    // A mesma chave da lista: a troca de etapa atualiza os dois
    queryKey: ['delivery-schedule-list', 'board', searchParams],
    queryFn: () => getDataOld({ route: 'deliveryScheduleRoute', filters }),
  })

  const columns = useMemo(() => {
    // Só as listas: um corpo de outro formato não derruba o quadro
    const groups: ListDeliveryScheduleDataType[] = Array.isArray(data?.data)
      ? data.data
      : []
    const today = new Date().toISOString().slice(0, 10)
    const cards: Card[] = groups.flatMap((group) =>
      (Array.isArray(group.deliveries) ? group.deliveries : [])
        .filter((delivery) => !['DONE', 'FINISHED'].includes(delivery.status))
        .map((delivery) => {
          const stages = Array.isArray(delivery.productionStages)
            ? delivery.productionStages
            : []
          const date = String(group.date || '').slice(0, 10)
          return {
            delivery,
            date,
            late: !!date && date < today,
            stage:
              stages.find((stage) => !CLOSED.includes(stage.status)) ?? null,
            done: stages.filter((stage) => CLOSED.includes(stage.status))
              .length,
            total: stages.length,
          }
        }),
    )
    // As colunas na ordem em que os setores aparecem nos fluxos
    const position = new Map<string, { sum: number; count: number }>()
    for (const card of cards) {
      ;(Array.isArray(card.delivery.productionStages)
        ? card.delivery.productionStages
        : []
      ).forEach((stage, index) => {
        const name = stage.stage?.name || ''
        const row = position.get(name) ?? { sum: 0, count: 0 }
        position.set(name, { sum: row.sum + index, count: row.count + 1 })
      })
    }
    const names = Array.from(
      new Set(
        cards
          .map((card) => card.stage?.stage?.name)
          .filter((name): name is string => !!name),
      ),
    )
    names.sort((a, b) => {
      const one = position.get(a)!
      const two = position.get(b)!
      return one.sum / one.count - two.sum / two.count || a.localeCompare(b)
    })
    const ready = cards.filter((card) => !card.stage)
    return [
      ...names.map((name) => ({
        name,
        cards: cards.filter((card) => card.stage?.stage?.name === name),
      })),
      ...(ready.length ? [{ name: READY, cards: ready }] : []),
    ]
  }, [data])

  if (isLoading) return <Skeleton className="m-4 h-[320px]" />
  if (!columns.length) {
    return (
      <p className="p-6 text-sm text-gray">
        Nenhum trabalho em andamento para mostrar no quadro.
      </p>
    )
  }

  return (
    <TooltipProvider>
      <div className="flex gap-4 overflow-x-auto p-4">
        {columns.map((column) => (
          <section
            key={column.name}
            className="flex w-[280px] shrink-0 flex-col gap-3 rounded-xl bg-gray-50 p-3"
          >
            <header className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-medium text-gray-900">
                {column.name === READY ? (
                  <>Pronto para entregar</>
                ) : (
                  column.name
                )}
              </h3>
              <span className="text-xs tabular-nums text-gray">
                {column.cards.length}
              </span>
            </header>
            {column.cards.map((card) => {
              const quotation = card.delivery.order?.quotation
              const description = `${quotation?.serie?.quotation || ''}-${quotation?.serie?.code || ''} - ${truncateString(60, quotation?.description)}`
              const stage = card.stage
              return (
                <article
                  key={card.delivery.id}
                  className="space-y-2 rounded-lg border border-gray-200 bg-white p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-gray-900">
                        {quotation?.client?.name || '-'}
                      </p>
                      <Link
                        href={`/vendas/ordens-de-servico/${card.delivery.order?.id}`}
                        className="block truncate text-xs text-gray hover:opacity-80"
                      >
                        {description}
                      </Link>
                    </div>
                    {stage && (
                      <StageStatusDropdown
                        currentStage={stage.stage?.id}
                        rowData={stage}
                        searchParams={searchParams}
                        canChangeStatus={canChangeStageStatus}
                        managedByProduction={
                          !!card.delivery.managedByProduction
                        }
                      >
                        <ActionButton
                          Icon={
                            sectorIcons[stage.stage?.icon]?.icon ||
                            IconQuestionMark
                          }
                          tooltip={`${stage.stage?.name} ${stageStatus[stage.status]?.tooltip || ''}`}
                          variant="neutralLight"
                          className={cn('p-2', stageStatus[stage.status]?.box)}
                        />
                      </StageStatusDropdown>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-gray">
                    <span>Entrega {card.date ? day(card.date) : '-'}</span>
                    {card.total > 0 && (
                      <span>
                        · {card.done} de {card.total} etapas
                      </span>
                    )}
                  </div>
                  {(card.late || stage?.status === 'PENDING') && (
                    <div className="flex flex-wrap gap-1.5">
                      {card.late && (
                        <Badge status variant="errorLight">
                          Atrasado
                        </Badge>
                      )}
                      {stage?.status === 'PENDING' && (
                        <Badge status variant="warningLight">
                          Com pendência
                        </Badge>
                      )}
                    </div>
                  )}
                </article>
              )
            })}
          </section>
        ))}
      </div>
    </TooltipProvider>
  )
}
