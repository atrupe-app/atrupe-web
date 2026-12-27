'use client'

// A tela do setor no LITE (área 9 §4.16; Maicol, 26/11/2026): a lista de
// trabalhos daquele setor, na ordem da entrega. Concluir aqui conclui o
// ícone do setor na Agenda de entrega, e o contrário também: é o mesmo
// registro (a etapa do item). Quem concluiu fica gravado.

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { AnimatePresence, motion } from 'motion/react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  IconArrowBackUp,
  IconChevronRight,
  IconCircleCheck,
  IconHistory,
  IconRoute,
} from '@tabler/icons-react'

import { Topbar } from '@/components/common/Topbar'
import { SectorIcon } from '@/components/common/SectorIcon'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Icon } from '@/components/ui/icon'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { SuccessMark } from '@/components/ui/sonner'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { updateItemNew } from '@/actions/_cruds'
import { FEATURES } from '@/consts/features'
import { useSector } from '@/hooks/queries/useSector'
import { usePermissions } from '@/hooks/usePermissions'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { usePlanErrorToast } from '@/hooks/usePlanErrorToast'
import { cn } from '@/lib/utils'
import { StagePendingDialog } from '../../agenda-de-entrega/components/DeliveryScheduleTable/Stages/StagePendingDialog'
import {
  WORK_QUERY,
  fetchHistory,
  fetchWork,
  type WorkItem,
  type WorkOrder,
} from '../work'

type View = 'open' | 'done'

const dayLabel = (iso: string) =>
  new Date(iso).toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
  })

// A linha da tabela com animação: a que sai some, as outras deslizam. Os
// tempos são os do sistema (--duration-slow, curva de desaceleração)
const MotionRow = motion.create(TableRow)
const ROW_MOTION = { duration: 0.3, ease: [0, 0, 0, 1] as const }
const ROW_EXIT = {
  opacity: 0,
  x: 64,
  transition: { duration: 0.35, ease: [0.4, 0, 1, 1] as const },
}

// O tempo em que o "V" fica na linha, em milissegundos
const CONCLUDE_PAUSE = 1400

const ORDER_KEY = 'atrupe:setores:ordem'

// Sem acento e sem maiúsculas, para a busca achar "criacao" em "Criação"
const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()

const ORDER_OPTIONS: { value: WorkOrder; label: string }[] = [
  { value: 'delivery', label: 'Por entrega' },
  { value: 'approval', label: 'Por fechamento' },
]

const isLate = (iso: string) => {
  const day = new Date(iso)
  const today = new Date()
  day.setHours(0, 0, 0, 0)
  today.setHours(0, 0, 0, 0)
  return day < today
}

export function SectorWork({ sectorId }: { sectorId: string }) {
  const [view, setView] = useState<View>('open')
  const [pending, setPending] = useState<WorkItem | null>(null)
  // A ordem da lista (Maicol, 26/12/2026): pela data de entrega ou pelo
  // fechamento, o pedido aprovado primeiro em cima. A escolha fica guardada
  // no navegador
  const [order, setOrder] = useState<WorkOrder>('delivery')
  useEffect(() => {
    if (window.localStorage.getItem(ORDER_KEY) === 'approval')
      setOrder('approval')
  }, [])
  const chooseOrder = (value: WorkOrder) => {
    setOrder(value)
    window.localStorage.setItem(ORDER_KEY, value)
  }
  const byApproval = order === 'approval'
  const queryClient = useQueryClient()
  const { notifyActionError } = usePlanErrorToast()
  const { hasPermission } = usePermissions()
  const { hasFeature } = usePlanFeatures()
  const canAct =
    hasPermission('production:delivery_schedule:edit') &&
    hasFeature(FEATURES.PRODUCTS.DELIVERY_STAGE_STATUS_CHANGE)

  const { data: sectors } = useSector({ isProductionStage: true })
  const sector = sectors?.find((item) => item.id === sectorId)

  const { data, isLoading } = useQuery({
    queryKey: [WORK_QUERY, sectorId, view, view === 'open' ? order : null],
    queryFn: () =>
      fetchWork({
        stageId: sectorId,
        view,
        order: view === 'open' ? order : undefined,
      }),
  })
  // A busca dentro do gerenciador (Maicol, 26/12/2026): pelo pedido, pelo
  // cliente, pelo item ou pela descrição, sem ir ao servidor
  const [search, setSearch] = useState('')
  const term = plain(search)
  const all = data?.items ?? []
  const items = term
    ? all.filter((work) =>
        plain(
          [
            work.reference,
            work.client,
            work.description,
            work.item,
            ...(work.complements ?? []),
          ]
            .filter(Boolean)
            .join(' '),
        ).includes(term),
      )
    : all
  const openCount = view === 'open' ? all.length : data?.counts?.[sectorId]

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: [WORK_QUERY] })
    queryClient.invalidateQueries({ queryKey: ['delivery-schedule-list'] })
  }

  const setStatus = async (work: WorkItem, status: string, ok: string) => {
    const res = await updateItemNew({
      route: `/sale/production-stage/item/${work.id}`,
      data: { status },
    })
    if (!res.success) {
      notifyActionError(res, 'Não foi possível alterar o trabalho')
      return
    }
    refresh()
    toast.success(ok)
  }

  // No LITE não há dependência entre os setores (Maicol, 27/11/2026): a
  // sequência dos ícones só organiza, e qualquer etapa pode ser concluída a
  // qualquer momento, sem aviso
  // Concluir era rápido a ponto de a pessoa nem notar (Maicol,
  // 26/12/2026): a linha mostra o "V" de concluído por um instante antes de
  // sair da lista
  const [concluding, setConcluding] = useState<string[]>([])
  const conclude = async (work: WorkItem) => {
    setConcluding((current) => [...current, work.id])
    const [res] = await Promise.all([
      updateItemNew({
        route: `/sale/production-stage/item/${work.id}`,
        data: { status: 'DONE' },
      }),
      new Promise((resolve) => setTimeout(resolve, CONCLUDE_PAUSE)),
    ])
    const clear = () =>
      setConcluding((current) => current.filter((id) => id !== work.id))
    if (!res.success) {
      notifyActionError(res, 'Não foi possível alterar o trabalho')
      clear()
      return
    }
    refresh()
    // A linha sai ainda verde, com o "V": a marca só é retirada depois de
    // ela ter saído da lista
    setTimeout(clear, 2000)
  }

  return (
    <div className="space-y-5">
      <Topbar
        title={data?.names?.[sectorId] || sector?.name || 'Setor'}
        previousPage="/producao/setores"
        supportText="Os trabalhos deste setor. Concluir aqui conclui o ícone do setor na Agenda de entrega."
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={view} onValueChange={(value) => setView(value as View)}>
          <TabsList>
            <TabsTrigger value="open">
              A fazer{openCount !== undefined ? ` (${openCount})` : ''}
            </TabsTrigger>
            <TabsTrigger value="done">
              Concluídos nos últimos 30 dias
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="flex flex-wrap items-center gap-3">
          <Input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por..."
            aria-label="Buscar nos trabalhos deste setor"
            className="h-10 w-[220px]"
          />
          {view === 'open' && (
            <Tabs
              value={order}
              onValueChange={(value) => chooseOrder(value as WorkOrder)}
            >
              <TabsList aria-label="Ordem da lista">
                {ORDER_OPTIONS.map((option) => (
                  <TabsTrigger key={option.value} value={option.value}>
                    {option.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          )}
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-12 w-full" />
              ))}
            </div>
          ) : !items.length ? (
            <div className="flex flex-col items-center gap-2 p-10 text-center text-sm text-gray">
              {sector && (
                <SectorIcon
                  name={sector.name}
                  icon={sector.icon}
                  sectorId={sector.id}
                  size="lg"
                />
              )}
              {term
                ? 'Nenhum trabalho encontrado com essa busca.'
                : view === 'open'
                  ? 'Nenhum trabalho a fazer neste setor.'
                  : 'Nenhum trabalho concluído neste setor nos últimos 30 dias.'}
            </div>
          ) : (
            <Table
              // Espaços menores entre as colunas: com a imagem, o Concluir
              // saía da tela na janela estreita (27/12/2026)
              className="[&_td:first-child]:pl-4 [&_td:last-child]:pr-4 [&_td]:px-2 [&_td]:py-3 [&_th:first-child]:pl-4 [&_th:last-child]:pr-4 [&_th]:px-2"
            >
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[104px]">
                    {view === 'open' && byApproval ? 'Fechado em' : 'Entrega'}
                  </TableHead>
                  <TableHead className="w-[48px]">Arte</TableHead>
                  <TableHead>Pedido</TableHead>
                  <TableHead>Item</TableHead>
                  <TableHead>Situação</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {/* O trabalho concluído some aos poucos e os de baixo sobem
                    para ocupar o lugar (Maicol, 26/12/2026) */}
                <AnimatePresence initial={false}>
                  {items.map((work) => (
                    <MotionRow
                      key={work.id}
                      layout
                      // Sai deslizando para a direita enquanto some
                      exit={ROW_EXIT}
                      transition={ROW_MOTION}
                      className={cn(
                        'transition-colors duration-slow',
                        concluding.includes(work.id) && '!bg-success-50',
                      )}
                    >
                      {view === 'open' && byApproval ? (
                        // Na ordem por fechamento, a data da aprovação em
                        // cima e a entrega logo abaixo, numa coluna só
                        <TableCell className="whitespace-nowrap">
                          <p className="capitalize">
                            {work.approvedAt ? dayLabel(work.approvedAt) : '-'}
                          </p>
                          <p
                            className={cn(
                              'text-xs text-gray',
                              isLate(work.scheduledDate) &&
                                'font-medium text-error-700',
                            )}
                          >
                            {`Entrega: ${dayLabel(work.scheduledDate)}`}
                          </p>
                        </TableCell>
                      ) : (
                        <TableCell
                          className={cn(
                            'whitespace-nowrap capitalize',
                            view === 'open' &&
                              isLate(work.scheduledDate) &&
                              'font-medium text-error-700',
                          )}
                        >
                          {dayLabel(work.scheduledDate)}
                        </TableCell>
                      )}
                      {/* A imagem do item, a mesma do orçamento; clicar abre
                          em tamanho inteiro. Sem imagem, o ícone do setor */}
                      <TableCell className="pr-0">
                        {work.image ? (
                          <a
                            href={work.image}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`Abrir a imagem de ${work.item}`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={work.image}
                              alt={work.item}
                              className="size-10 rounded-md border border-gray-200 object-cover"
                            />
                          </a>
                        ) : (
                          <SectorIcon
                            name={work.sector.name}
                            icon={work.sector.icon}
                            sectorId={work.sector.id}
                            size="md"
                            className="size-10"
                          />
                        )}
                      </TableCell>
                      <TableCell>
                        <Link
                          href={`/vendas/orcamentos/${work.quotationId}`}
                          className="font-medium text-gray-900 hover:text-brand-700 hover:underline"
                        >
                          {work.reference || '-'}
                        </Link>
                        <p className="text-xs text-gray">
                          {work.client || work.description || '-'}
                        </p>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="min-w-0">
                            <p className="text-gray-900">{work.item || '-'}</p>
                            {/* O que este setor faz a mais neste item: os
                              complementos da etapa dele (20/12/2026) */}
                            {work.complements?.length ? (
                              <p className="text-xs text-gray-600">
                                {`Complementos: ${work.complements.join(', ')}`}
                              </p>
                            ) : null}
                            <p className="text-xs text-gray">{work.measure}</p>
                          </div>
                          {work.flow.length > 1 && <FlowButton work={work} />}
                        </div>
                      </TableCell>
                      <TableCell>
                        <WorkStatus work={work} view={view} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right">
                        {concluding.includes(work.id) ? (
                          <div
                            role="status"
                            className="flex items-center justify-end gap-2 text-sm font-semibold text-success-700"
                          >
                            <SuccessMark className="!size-7" />
                            Concluído
                          </div>
                        ) : null}
                        {canAct &&
                          !concluding.includes(work.id) &&
                          (view === 'open' ? (
                            <div className="flex justify-end gap-2">
                              <HistoryButton work={work} />
                              <Button
                                type="button"
                                size="sm"
                                variant="neutralOutline"
                                onClick={() => setPending(work)}
                              >
                                Pendência
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                RightIcon={IconCircleCheck}
                                onClick={() => conclude(work)}
                              >
                                Concluir
                              </Button>
                            </div>
                          ) : (
                            <div className="flex justify-end gap-2">
                              <HistoryButton work={work} />
                              <Button
                                type="button"
                                size="sm"
                                variant="neutralOutline"
                                RightIcon={IconArrowBackUp}
                                onClick={() =>
                                  setStatus(
                                    work,
                                    'NOT_STARTED',
                                    'Trabalho voltou para a lista',
                                  )
                                }
                              >
                                Reabrir
                              </Button>
                            </div>
                          ))}
                      </TableCell>
                    </MotionRow>
                  ))}
                </AnimatePresence>
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <StagePendingDialog
        searchParams={{}}
        open={!!pending}
        setOpen={(value) => {
          if (!value) {
            setPending(null)
            refresh()
          }
        }}
        rowData={
          pending
            ? {
                id: pending.id,
                stage: {
                  id: pending.sector.id,
                  name: pending.sector.name,
                  icon: pending.sector.icon ?? '',
                },
                status: pending.status,
                prevStatus: '',
                notes: pending.notes ?? '',
              }
            : undefined
        }
        route={
          pending ? `/sale/production-stage/item/${pending.id}` : undefined
        }
      />
    </div>
  )
}

function WorkStatus({ work, view }: { work: WorkItem; view: View }) {
  if (view === 'done') {
    const when = work.doneAt
      ? new Date(work.doneAt).toLocaleString('pt-BR', {
          day: '2-digit',
          month: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        })
      : null
    return (
      <div className="flex flex-col items-start gap-0.5">
        <Badge status variant="successLight">
          Concluído
        </Badge>
        {(work.doneByName || when) && (
          <span className="text-xs text-gray">
            {[work.doneByName, when].filter(Boolean).join(' · ')}
          </span>
        )}
      </div>
    )
  }
  if (work.status === 'PENDING') {
    return (
      <div className="flex flex-col items-start gap-0.5">
        <Badge status variant="warningLight">
          Pendência
        </Badge>
        {work.notes && (
          <span
            className="max-w-64 truncate text-xs text-gray"
            title={work.notes}
          >
            {work.notes}
          </span>
        )}
      </div>
    )
  }
  if (work.status === 'IN_PROGRESS') {
    return (
      <Badge status variant="blueLight">
        Em andamento
      </Badge>
    )
  }
  return (
    <Badge status variant="blueGreenLight">
      Pode começar
    </Badge>
  )
}

// O histórico das ações na etapa (Maicol, 26/12/2026): quem fez, o quê e
// quando, pelo usuário que estava logado
const HISTORY_ACTIONS: Record<string, { label: string }> = {
  NOT_STARTED: { label: 'Voltou para a lista' },
  IN_PROGRESS: { label: 'Iniciou' },
  PAUSED: { label: 'Pausou' },
  PENDING: { label: 'Apontou pendência' },
  DONE: { label: 'Concluiu' },
  CANCELED: { label: 'Cancelou' },
}

function HistoryButton({ work }: { work: WorkItem }) {
  const [open, setOpen] = useState(false)
  const { data, isLoading } = useQuery({
    queryKey: [WORK_QUERY, 'history', work.id, work.status],
    queryFn: () => fetchHistory(work.id),
    enabled: open,
  })
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          size="icon"
          variant="neutralGhost"
          aria-label="Histórico do trabalho"
          title="Histórico do trabalho"
        >
          <Icon icon={IconHistory} size="sm" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 space-y-2 text-left">
        <p className="text-sm font-semibold text-gray-900">Histórico</p>
        {isLoading ? (
          <Skeleton className="h-10 w-full" />
        ) : !data?.length ? (
          <p className="text-sm text-gray">Nenhuma ação registrada ainda.</p>
        ) : (
          <ul className="space-y-2">
            {data.map((row) => (
              <li key={row.id} className="text-sm">
                <p className="flex flex-wrap items-center gap-2 text-gray-900">
                  {HISTORY_ACTIONS[row.toStatus]?.label ?? row.toStatus}
                  {row.grouped && (
                    <Badge variant="neutralLight">Ação agrupada</Badge>
                  )}
                </p>
                {row.notes && (
                  <p className="text-xs text-gray-700">{row.notes}</p>
                )}
                <p className="text-xs text-gray">
                  {[
                    row.byName,
                    new Date(row.createdAt).toLocaleString('pt-BR', {
                      day: '2-digit',
                      month: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    }),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  )
}

// O fluxo inteiro do item (área 9 §4.16): a sequência dos setores, para ter
// noção do que falta. Só para ver: na tela do setor se conclui só a etapa
// dele; as outras se concluem na tela de cada setor ou na Agenda de entrega
function FlowButton({ work }: { work: WorkItem }) {
  const stateText = (status: string, current: boolean) =>
    current
      ? 'este setor'
      : status === 'DONE'
        ? 'concluído'
        : status === 'PENDING'
          ? 'com pendência'
          : status === 'CANCELED'
            ? 'cancelado'
            : 'a fazer'
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          size="iconSm"
          variant="neutralGhost"
          aria-label="Ver o fluxo do item"
          title="Ver o fluxo do item"
        >
          <Icon icon={IconRoute} size="sm" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto max-w-[560px] p-4">
        <p className="mb-3 text-xs font-medium text-gray-600">
          O fluxo de {work.item || 'este item'}
        </p>
        <div className="flex flex-wrap items-start gap-1">
          {work.flow.map((step, index) => (
            <div key={step.id} className="flex items-start gap-1">
              {index > 0 && (
                <Icon
                  icon={IconChevronRight}
                  size="sm"
                  className="mt-2 text-gray-400"
                />
              )}
              <div
                className={cn(
                  'flex w-20 flex-col items-center gap-1 rounded-lg p-1 text-center',
                  step.current && 'bg-brand-50 ring-1 ring-brand-300',
                )}
              >
                <SectorIcon
                  name={step.sector.name}
                  icon={step.sector.icon}
                  sectorId={step.sector.id}
                  size="md"
                  state={
                    step.status === 'DONE'
                      ? 'done'
                      : step.current
                        ? 'default'
                        : 'muted'
                  }
                />
                <span className="text-xs font-medium text-gray-900">
                  {step.sector.name}
                </span>
                <span
                  className={cn(
                    'text-xs',
                    step.status === 'DONE'
                      ? 'text-success-700'
                      : step.status === 'PENDING'
                        ? 'text-warning-700'
                        : 'text-gray',
                  )}
                >
                  {stateText(step.status, step.current)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}
