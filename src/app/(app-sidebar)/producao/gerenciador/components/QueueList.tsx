'use client'

// A fila em lista (GP-48 itens 1 a 3, 6, 7 e 12): uma linha por trabalho,
// para o setor com muitos trabalhos por dia (a impressão tem em média 20).
// Arte, previsão, cliente e O.S., máquina e qualidade, quantidade e medida,
// tempo, situação, sinais e ações. Clicar na linha abre a janela da tarefa.
// Arrastar dentro do mesmo dia e da mesma máquina troca a ordem: os
// horários ficam no lugar e os trabalhos trocam de vaga.
// No gerenciador coletivo (arrastar colaborador), soltar a pessoa na linha
// liga o relógio dela no trabalho (Maicol, 24/11/2026: todos os
// gerenciadores em lista, como no legado; o Quadro saiu).

// React
import { useState, type ReactNode } from 'react'

// UI
import { Badge } from '@/components/ui/badge'
import { Icon } from '@/components/ui/icon'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

// Components
import { SectorIcon } from '@/components/common/SectorIcon'
import { duration, taskStatusBadge } from './TaskDetailDialog'

// Types
import { blocksOf, type TaskBlock, type TaskView } from '../manager'
import {
  excess,
  forecastKey,
  hhmm,
  remainingOf,
  type Forecast,
} from '../forecast'

// Utils
import { cn } from '@/lib/utils'
import { shortDate } from './shared'

// Icons
import {
  IconLock,
  IconLockOpen,
  IconHourglass,
  IconMessage,
  IconGripVertical,
  IconListDetails,
  IconPaperclip,
  IconAlertTriangle,
  IconArrowsExchange,
} from '@tabler/icons-react'

// A linha da lista: a tarefa e, no grupo de um dia, o bloco de agenda dela
// naquele dia (GP-52). A tarefa dividida tem uma linha em cada dia
export type QueueRow = TaskView & { block?: TaskBlock }

// A linha é do bloco 1 (ou não tem bloco): o horário, o cadeado e o arrastar
// são os do agendamento da tarefa
const isFirstBlock = (row: QueueRow) => !row.block || row.block.slotId === null

/**
 * O selo da linha que não é do bloco 1 (GP-52), com os termos da janela da
 * tarefa (TaskSlots): "Bloco 2" ou "Extra".
 */
export function BlockBadge({
  task,
  block,
}: {
  task: TaskView
  block?: TaskBlock
}) {
  if (!block || block.slotId === null) return null
  // O número como TaskSlots conta: a posição em slots, depois do bloco 1
  const index = (task.slots || []).findIndex((slot) => slot.id === block.slotId)
  const number =
    index >= 0
      ? index + 2
      : blocksOf(task).findIndex((item) => item.slotId === block.slotId) + 1
  return (
    <Badge
      variant={block.kind === 'EXTRA' ? 'warningLight' : 'neutralLight'}
      size="sm"
      className="shrink-0"
    >
      {block.kind === 'EXTRA' ? 'Extra' : `Bloco ${number}`}
    </Badge>
  )
}

export type QueueGroup = {
  key: string
  title: string
  hint?: string
  // O total de horas do dia (GP-48 item 3)
  minutes?: number
  tasks: QueueRow[]
  // Só o dia agendado aceita arrastar para trocar a ordem
  sortable?: boolean
  // Feriado ou dia sem expediente: o título e o aviso em vermelho (GP-49)
  alert?: boolean
}

// Seleção, entrega, imagem, previsão, tempo, O.S. e cliente, qualidade,
// quantidade, situação e ações. A máquina saiu da linha (Maicol,
// 27/12/2026): quem separa por equipamento são os tipos de tarefa, em cima
// da fila; da qualidade fica a abreviatura
const COLUMNS =
  'grid grid-cols-[28px_76px_52px_minmax(76px,0.8fr)_64px_minmax(100px,1.4fr)_56px_minmax(76px,1fr)_60px_156px] items-center gap-2'

// No coletivo, uma coluna reservada para quem está na tarefa (como no
// legado, Maicol 25/11/2026)
const COLUMNS_SLOT =
  'grid grid-cols-[28px_76px_52px_minmax(76px,0.8fr)_64px_minmax(96px,1.4fr)_56px_minmax(72px,1fr)_60px_112px_140px] items-center gap-2'

// A Agenda de todos os setores: a coluna leva a etapa e o setor, e não há
// ações na linha
const COLUMNS_SECTOR =
  'grid grid-cols-[28px_76px_52px_minmax(76px,0.8fr)_64px_minmax(100px,1.3fr)_minmax(110px,1.3fr)_minmax(76px,1fr)_60px_24px] items-center gap-2'

// A cor da bolinha da situação, as mesmas de Produção › Setores
const STATUS_DOT: Record<string, string> = {
  NOT_STARTED: 'bg-gray-400',
  IN_PROGRESS: 'bg-blue-500',
  PAUSED: 'bg-blue-light-500',
  PENDING: 'bg-warning-500',
  DONE: 'bg-success-500',
  CANCELED: 'bg-error-500',
}

// A data da linha: o dia da semana por extenso em cima do dia e mês, como em
// Produção › Setores. A data vem só com o dia ou com a hora
const dateOf = (value: string) =>
  new Date(value.length === 10 ? `${value}T12:00:00` : value)
const weekdayOf = (value: string) =>
  dateOf(value)
    .toLocaleDateString('pt-BR', { weekday: 'long' })
    .replace('-feira', '')
const dayMonthOf = (value: string) =>
  dateOf(value).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
  })

const NO_FORECASTS = new Map<string, Forecast>()
const NO_SELECTION = new Set<string>()

export function QueueList({
  groups,
  forecasts = NO_FORECASTS,
  selected = NO_SELECTION,
  onSelect,
  onOpen,
  actions,
  showSector = false,
  onLock,
  onReorder,
  showForecast = true,
  person = null,
  onDropPerson,
  slot,
}: {
  groups: QueueGroup[]
  forecasts?: Map<string, Forecast>
  // Sem onSelect, a linha não tem a caixa de seleção (a Agenda viva)
  selected?: Set<string>
  onSelect?: (id: string, checked: boolean) => void
  onOpen: (id: string) => void
  actions?: (item: TaskView) => ReactNode
  // A Agenda viva junta todos os setores: o setor vai na linha
  showSector?: boolean
  // O cadeado na agenda (24/11/2026): travar ou destravar o trabalho
  onLock?: (item: TaskView) => void
  onReorder?: (dragged: TaskView, target: TaskView) => void
  showForecast?: boolean
  // A pessoa que está sendo arrastada do painel de colaboradores
  person?: string | null
  onDropPerson?: (item: TaskView) => void
  // A coluna reservada do coletivo: quem está na tarefa
  slot?: (item: TaskView) => ReactNode
}) {
  const [dragging, setDragging] = useState<TaskView | null>(null)
  const columns = showSector ? COLUMNS_SECTOR : slot ? COLUMNS_SLOT : COLUMNS
  // A primeira coluna nasce na data de entrega; o título troca para a data
  // da aprovação e volta (Maicol, 27/12/2026, como em Setores)
  const [byApproval, setByApproval] = useState(false)

  // Troca só no mesmo dia e na mesma máquina (GP-48 item 6). A troca mexe no
  // agendamento da tarefa: só entre linhas do bloco 1 (GP-52)
  const canSwap = (target: QueueRow) =>
    !!dragging &&
    isFirstBlock(target) &&
    dragging.id !== target.id &&
    dragging.schedule?.date === target.schedule?.date &&
    (dragging.machine || '') === (target.machine || '')

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
      <div className={slot ? 'min-w-[860px]' : 'min-w-[760px]'}>
        <div
          className={cn(
            columns,
            'border-b border-gray-200 bg-gray-50 px-4 py-1.5 text-xs font-medium text-gray',
          )}
        >
          <span />
          <span>
            <button
              type="button"
              onClick={() => setByApproval((value) => !value)}
              title={
                byApproval
                  ? 'Mostrando a data da aprovação. Clique para ver a entrega.'
                  : 'Mostrando a data de entrega. Clique para ver a aprovação.'
              }
              className="-mx-1.5 flex items-center gap-1 rounded-md border border-gray-200 bg-white px-1.5 py-0.5 text-gray-900 hover:border-brand-400 hover:text-brand-700"
            >
              {byApproval ? 'Aprov.' : 'Entrega'}
              <Icon icon={IconArrowsExchange} size="sm" />
            </button>
          </span>
          <span>Imagem</span>
          <span>Previsão</span>
          <span>Tempo</span>
          <span>O.S. e cliente</span>
          <span>{showSector ? 'Etapa e máquina' : 'Qualid.'}</span>
          <span>Quantidade</span>
          <span>Situação</span>
          {slot && (
            <span className="sticky right-[156px] -mr-2 bg-gray-50 pl-3 pr-2">
              Na tarefa
            </span>
          )}
          {/* Sem ações na linha (a Agenda de todos os setores), a coluna
              não fica presa: presa e vazia, cobria o Tempo */}
          <span
            className={cn(
              'text-right',
              actions && 'sticky right-0 -mr-4 bg-gray-50 pr-4',
            )}
          >
            {actions ? 'Ações' : ''}
          </span>
        </div>

        {groups.map((group) => (
          <section key={group.key}>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-gray-100 bg-gray-25 px-4 py-1.5">
              <h3
                className={cn(
                  'text-xs font-semibold text-gray-900',
                  group.alert && 'text-error-700',
                )}
              >
                {group.title}
                <span className="font-normal text-gray">
                  {' '}
                  ({group.tasks.length})
                </span>
              </h3>
              {group.minutes !== undefined && group.minutes > 0 && (
                <span className="text-xs text-gray-700">
                  {duration(group.minutes)} no dia
                </span>
              )}
              {group.hint && (
                <span
                  className={cn(
                    'text-xs text-gray',
                    group.alert && 'font-medium text-error-700',
                  )}
                >
                  {group.hint}
                </span>
              )}
            </div>

            {group.tasks.map((item) => {
              // A previsão da linha é a do próprio bloco (GP-52): o bloco 2
              // em outro dia mostra o horário dele; o cadeado é da tarefa
              const forecast = forecasts.get(forecastKey(item.id, item.block))
              const badge = taskStatusBadge(item)
              const swap = group.sortable && canSwap(item)
              const sortable =
                !!group.sortable && !!onReorder && isFirstBlock(item)
              // A tarefa dividida: a linha mostra os minutos do bloco do dia
              const split = !!item.block && blocksOf(item).length > 1
              const takesPerson =
                !!person &&
                !!onDropPerson &&
                item.status !== 'DONE' &&
                item.status !== 'CANCELED'
              return (
                <div
                  key={
                    item.block?.slotId
                      ? `${item.id}:${item.block.slotId}`
                      : item.id
                  }
                  role="button"
                  tabIndex={0}
                  draggable={sortable}
                  onDragStart={() => setDragging(item)}
                  onDragEnd={() => setDragging(null)}
                  onDragOver={(event) =>
                    (swap || takesPerson) && event.preventDefault()
                  }
                  onDrop={() => {
                    if (takesPerson) onDropPerson?.(item)
                    else if (dragging && swap) onReorder?.(dragging, item)
                    setDragging(null)
                  }}
                  onClick={() => onOpen(item.id)}
                  onKeyDown={(event) =>
                    event.key === 'Enter' && onOpen(item.id)
                  }
                  className={cn(
                    columns,
                    'cursor-pointer border-b border-gray-100 px-4 py-2 type-queue-row transition last:border-b-0 hover:bg-gray-25',
                    (swap || takesPerson) &&
                      'bg-brand-25 outline-dashed outline-1 outline-brand-400',
                    selected.has(item.id) && 'bg-brand-25',
                    item.alert && 'border-l-4 border-l-error-600',
                  )}
                >
                  <div
                    className="flex items-center gap-1"
                    onClick={(event) => event.stopPropagation()}
                    onKeyDown={(event) => event.stopPropagation()}
                    role="presentation"
                  >
                    {sortable && (
                      <Icon
                        icon={IconGripVertical}
                        size="sm"
                        label="Arraste para trocar a ordem"
                        className="cursor-grab text-gray-400"
                      />
                    )}
                    {onSelect && (
                      <Checkbox
                        aria-label={`Selecionar ${item.code}`}
                        checked={selected.has(item.id)}
                        onCheckedChange={(checked) =>
                          onSelect(item.id, checked === true)
                        }
                      />
                    )}
                  </div>

                  <div className="whitespace-nowrap capitalize text-gray-900">
                    {byApproval ? (
                      <>
                        <p className="font-medium">
                          {item.project.approvedAt
                            ? dayMonthOf(item.project.approvedAt)
                            : '-'}
                        </p>
                        <p className="normal-case text-gray">
                          Entrega {shortDate(item.project.due)}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="font-medium">
                          {weekdayOf(item.project.due)}
                        </p>
                        <p>{dayMonthOf(item.project.due)}</p>
                      </>
                    )}
                  </div>

                  {item.itemImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.itemImage}
                      alt={item.itemName}
                      className="aspect-[4/3] w-12 rounded-md border border-gray-200 object-cover"
                    />
                  ) : (
                    <SectorIcon
                      name={item.sector}
                      size="md"
                      className="size-9"
                    />
                  )}

                  <div className="flex items-start gap-1.5">
                    {item.schedule && item.status === 'NOT_STARTED' && (
                      <button
                        type="button"
                        disabled={!onLock}
                        aria-label={
                          item.locked
                            ? 'Travada na agenda: clique para destravar'
                            : 'Travar na agenda'
                        }
                        title={
                          item.locked
                            ? 'Travada na agenda: a agenda viva não adianta nem atrasa'
                            : 'Travar na agenda'
                        }
                        onClick={(event) => {
                          event.stopPropagation()
                          onLock?.(item)
                        }}
                        className={cn(
                          'mt-0.5 rounded p-0.5 disabled:cursor-default',
                          item.locked
                            ? 'text-brand-600'
                            : 'text-gray-300 hover:text-gray-600',
                          !onLock && !item.locked && 'hidden',
                        )}
                      >
                        <Icon
                          icon={item.locked ? IconLock : IconLockOpen}
                          size="sm"
                        />
                      </button>
                    )}
                    <ForecastCell
                      item={item}
                      forecast={showForecast ? forecast : undefined}
                    />
                  </div>

                  <div className="type-queue-row">
                    {/* A etapa sem tempo na composição (a vazia que veio do
                        LITE) entra na fila sem previsão, com o aviso */}
                    {!item.estimatedMinutes && !(split && item.block) ? (
                      <p
                        className="text-warning-700"
                        title="A etapa não tem tempo na composição do produto"
                      >
                        Sem tempo previsto
                      </p>
                    ) : (
                      <p className="text-gray-800">
                        {duration(
                          split && item.block
                            ? item.block.minutes
                            : item.estimatedMinutes,
                        )}
                      </p>
                    )}
                    {split && (
                      <p className="text-gray">
                        vendido {duration(item.estimatedMinutes)}
                      </p>
                    )}
                    {item.actualMinutes > 0 && (
                      <p className="text-gray">
                        falta {duration(remainingOf(item))}
                      </p>
                    )}
                  </div>

                  {/* Só o número da O.S. e o cliente (Maicol, 27/12/2026): o
                      resto está na janela que o botão abre */}
                  <div className="min-w-0">
                    <p className="flex items-center gap-1 font-medium text-gray-900">
                      <span className="truncate">
                        O.S. {item.project.number}
                      </span>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation()
                          onOpen(item.id)
                        }}
                        aria-label={`Ver todas as informações de ${item.itemName}`}
                        title="Ver todas as informações"
                        className="shrink-0 rounded p-0.5 text-gray hover:bg-gray-100 hover:text-gray-900"
                      >
                        <Icon icon={IconListDetails} size="sm" />
                      </button>
                    </p>
                    <p className="truncate text-gray">{item.project.client}</p>
                  </div>

                  {showSector ? (
                    <div className="min-w-0 type-queue-row">
                      <p className="flex items-center gap-1.5 truncate text-gray-800">
                        {showSector && (
                          <SectorIcon name={item.sector} size="sm" />
                        )}
                        <span className="truncate">
                          {showSector ? `${item.stageName} · ` : ''}
                          {item.machine ||
                            (showSector ? item.sector : item.stageName)}
                        </span>
                      </p>
                      {item.machineQuality && (
                        <p className="truncate text-gray">
                          {item.machineQuality}
                        </p>
                      )}
                    </div>
                  ) : (
                    // Só a abreviatura da qualidade; a máquina e o nome
                    // inteiro aparecem ao passar o mouse e na janela
                    <div
                      className="min-w-0 truncate font-medium text-gray-800"
                      title={[item.machine, item.machineQuality]
                        .filter(Boolean)
                        .join(' · ')}
                    >
                      {item.machineQualityShort || item.machineQuality || '-'}
                    </div>
                  )}

                  <div className="min-w-0 type-queue-row text-gray-700">
                    <p className="truncate text-gray-900">
                      {item.measureText.split(' · ')[0]}
                    </p>
                    {item.measureText.includes(' · ') && (
                      <p className="truncate text-gray">
                        {item.measureText.split(' · ').slice(1).join(' · ')}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {/* Só a bolinha com a cor da situação; o nome aparece ao
                        passar o mouse (Maicol, 27/12/2026, como em Setores) */}
                    <TooltipProvider delayDuration={100}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span
                            role="img"
                            aria-label={badge.text}
                            className="inline-flex size-6 items-center justify-center"
                          >
                            <span
                              className={cn(
                                'size-3 rounded-full',
                                STATUS_DOT[item.status] ?? 'bg-gray-400',
                              )}
                            />
                          </span>
                        </TooltipTrigger>
                        <TooltipContent>{badge.text}</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <BlockBadge task={item} block={item.block} />
                    {item.priority === 'URGENT' && (
                      <Badge variant="errorLight" size="sm">
                        Urgente
                      </Badge>
                    )}
                    {!!item.comments && (
                      <span className="flex items-center gap-0.5 type-queue-row text-gray">
                        <Icon
                          icon={IconMessage}
                          size="sm"
                          label="Comentários"
                        />
                        {item.comments}
                      </span>
                    )}
                    {item.attachments.length > 0 && (
                      <Icon
                        icon={IconPaperclip}
                        size="sm"
                        label="Tem anexos"
                        className="text-gray"
                      />
                    )}
                    {item.blocked && item.status === 'NOT_STARTED' && (
                      <Icon
                        icon={IconHourglass}
                        size="sm"
                        label={`Espera ${item.blockedBy || 'a etapa anterior'}`}
                        className="text-gray"
                      />
                    )}
                    {item.alert && (
                      <Icon
                        icon={IconAlertTriangle}
                        size="sm"
                        label={
                          item.alert.kind === 'OVERDUE'
                            ? 'Passou do horário planejado'
                            : item.alert.kind === 'LATE_PREDECESSOR'
                              ? 'Etapa anterior atrasou'
                              : 'Entrega em risco'
                        }
                        className="text-error-600"
                      />
                    )}
                  </div>

                  {/* No coletivo, quem está na tarefa fica preso junto das
                      ações: é onde se solta o colaborador */}
                  {slot && (
                    <div
                      className="sticky right-[156px] -my-2 -mr-2 flex items-center self-stretch bg-white py-2 pl-3 pr-2 shadow-[-8px_0_8px_-8px_rgba(16,24,40,0.12)]"
                      onClick={(event) => event.stopPropagation()}
                      onKeyDown={(event) => event.stopPropagation()}
                      role="presentation"
                    >
                      {slot(item)}
                    </div>
                  )}

                  {/* Presa à direita: em tela estreita a tabela rola, mas o
                      Play e o Agendar ficam sempre à vista (27/12/2026) */}
                  <div
                    className={cn(
                      actions &&
                        'sticky right-0 -my-2 -mr-4 flex flex-wrap content-center items-center justify-end gap-1.5 self-stretch bg-white py-2 pr-4',
                      actions &&
                        !slot &&
                        'pl-3 shadow-[-8px_0_8px_-8px_rgba(16,24,40,0.12)]',
                    )}
                    onClick={(event) => event.stopPropagation()}
                    onKeyDown={(event) => event.stopPropagation()}
                    role="presentation"
                  >
                    {actions?.(item)}
                  </div>
                </div>
              )
            })}
            {!group.tasks.length && (
              <p className="px-4 py-3 type-queue-row text-gray">Nada aqui.</p>
            )}
          </section>
        ))}
      </div>
    </div>
  )
}

// A previsão: início e fim; o excedente do intervalo em laranja e o do fim
// do dia em vermelho; começar fora do expediente, também (GP-48 item 12)
function ForecastCell({
  item,
  forecast,
}: {
  item: TaskView
  forecast?: Forecast
}) {
  if (!forecast) {
    return (
      <span className="type-queue-row text-gray">
        {item.schedule?.start ?? (item.schedule ? 'Só o dia' : 'Sem horário')}
      </span>
    )
  }
  return (
    // Um horário em cima do outro e, numa terceira linha, centralizado e
    // entre parênteses, o quanto passa (Maicol, 27/12/2026)
    <div className="type-queue-row inline-flex flex-col items-center">
      <p
        className={cn(
          'font-medium tabular-nums text-gray-900',
          forecast.outside && 'text-error-700',
        )}
      >
        {hhmm(forecast.start)}
      </p>
      <p
        className={cn(
          'font-medium tabular-nums text-gray-900',
          forecast.outside && 'text-error-700',
        )}
      >
        {hhmm(forecast.end)}
      </p>
      <p className="flex flex-col items-center text-center">
        {/* Só o quanto passou; o motivo aparece ao passar o mouse (Maicol,
            27/12/2026) */}
        {forecast.breakExcess > 0 && (
          <ExcessHint
            text={`(${excess(forecast.breakExcess)})`}
            hint={`Passa ${excess(forecast.breakExcess).slice(1)} do horário do intervalo`}
            className="text-warning-700"
          />
        )}
        {forecast.maintenance && (
          <span className="font-medium text-error-700">
            na manutenção ({forecast.maintenance})
          </span>
        )}
        {forecast.offDay && (
          <span className="font-medium text-error-700">
            {forecast.offDay === 'HOLIDAY' ? 'feriado' : 'dia sem expediente'}
          </span>
        )}
        {forecast.dayExcess > 0 && (
          <ExcessHint
            text={`(${excess(forecast.dayExcess)})`}
            hint={`Termina ${excess(forecast.dayExcess).slice(1)} depois do expediente`}
            className="text-error-700"
          />
        )}
        {forecast.delayMinutes > 0 && (
          <span className="text-gray">
            {item.schedule?.start &&
            item.schedule.start !== hhmm(forecast.start)
              ? `era ${item.schedule.start}`
              : `atrasa ${duration(forecast.delayMinutes)}`}
          </span>
        )}
      </p>
    </div>
  )
}

// O quanto a previsão passa do horário, com o motivo na dica
function ExcessHint({
  text,
  hint,
  className,
}: {
  text: string
  hint: string
  className: string
}) {
  return (
    <TooltipProvider delayDuration={100}>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className={cn('font-medium tabular-nums', className)}>
            {text}
          </span>
        </TooltipTrigger>
        <TooltipContent>{hint}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
