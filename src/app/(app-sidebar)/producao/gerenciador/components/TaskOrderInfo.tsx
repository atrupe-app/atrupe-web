'use client'

// As informações completas do trabalho na janela da tarefa (Maicol,
// 27/12/2026): a linha da fila mostra só o essencial. Em cima, só a
// explicação do item (aprovação, vendedor, entrega, especificação, máquina
// e qualidade); no fim da janela, a sanfona com os outros itens da mesma
// ordem de serviço, resumidos, com o que permite achar cada um.

// React
import { useState } from 'react'

// UI
import {
  Accordion,
  AccordionItem,
  AccordionContent,
  AccordionTrigger,
} from '@/components/ui/accordion'

// Components
import { duration, taskStatusBadge } from './TaskDetailDialog'

// Types
import type { TaskView } from '../manager'

// Actions
import { getProject } from '@/actions/production-manager'

const dateOf = (value?: string | null) =>
  value
    ? new Date(
        value.length === 10 ? `${value}T12:00:00` : value,
      ).toLocaleDateString('pt-BR')
    : '-'

// A cor da bolinha da situação, as mesmas da fila
const STATUS_DOT: Record<string, string> = {
  NOT_STARTED: 'bg-gray-400',
  IN_PROGRESS: 'bg-blue-500',
  PAUSED: 'bg-blue-light-500',
  PENDING: 'bg-warning-500',
  DONE: 'bg-success-500',
  CANCELED: 'bg-error-500',
}

export function TaskOrderInfo({ task }: { task: TaskView }) {
  const facts: [string, string | null | undefined][] = [
    ['Ordem de serviço', task.project.number],
    ['Cliente', task.project.client],
    ['Vendedor', task.project.seller],
    ['Aprovação', dateOf(task.project.approvedAt)],
    ['Entrega', dateOf(task.project.due)],
    ['Tipo de entrega', task.project.deliveryType],
    ['Item', task.itemName],
    ['Quantidade e medida', task.measureText],
    ['Especificação', task.fields.join(' · ')],
    ['Etapa', `${task.stageName} · ${task.sector}`],
    ['Máquina', task.machine],
    ['Qualidade', task.machineQuality],
    [
      'Tempo previsto',
      task.estimatedMinutes ? duration(task.estimatedMinutes) : null,
    ],
    ['Observação de produção', task.note],
  ]
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-2 rounded-lg border border-gray-200 px-4 py-3 text-sm sm:grid-cols-3">
      {facts
        .filter(([, value]) => !!value)
        .map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs text-gray">{label}</dt>
            <dd className="break-words text-gray-900">{value}</dd>
          </div>
        ))}
    </dl>
  )
}

// A sanfona do fim da janela: os outros itens da mesma ordem de serviço,
// cada um com a imagem, a quantidade e, por etapa, o código da tarefa, onde
// ela está e a situação
export function TaskOrderOthers({ task }: { task: TaskView }) {
  const [others, setOthers] = useState<TaskView[] | null>(null)
  const [hidden, setHidden] = useState(0)
  const [failed, setFailed] = useState(false)

  // Busca a ordem de serviço só quando a sanfona abre
  const load = async (value: string) => {
    if (!value || others) return
    const res = await getProject({ id: task.projectId })
    if (!res.success || !res.data) return setFailed(true)
    setOthers(
      res.data.tasks.filter(
        (other) =>
          (other.quotationItemId ?? other.itemName) !==
          (task.quotationItemId ?? task.itemName),
      ),
    )
    setHidden(res.data.hidden)
  }

  // Os itens da ordem, cada um com as etapas dele, na ordem em que vêm
  const items = new Map<string, TaskView[]>()
  for (const other of others || []) {
    const key = other.quotationItemId ?? other.itemName
    items.set(key, [...(items.get(key) || []), other])
  }

  return (
    <Accordion type="single" collapsible onValueChange={load}>
      <AccordionItem
        value="itens"
        className="mt-0 rounded-lg border border-gray-200 px-4 pb-0"
      >
        <AccordionTrigger className="py-3 text-sm">
          Outros itens da O.S. {task.project.number}
        </AccordionTrigger>
        <AccordionContent className="pb-3">
          {failed ? (
            <p className="text-sm text-gray">
              Não foi possível carregar os itens desta ordem de serviço. Feche e
              abra de novo para tentar outra vez.
            </p>
          ) : !others ? (
            <p className="text-sm text-gray">Carregando…</p>
          ) : !items.size ? (
            <p className="text-sm text-gray">
              Esta ordem de serviço não tem outros itens na produção.
            </p>
          ) : (
            <ul className="space-y-3">
              {Array.from(items.entries()).map(([key, steps]) => (
                <li key={key} className="flex items-start gap-3">
                  {steps[0].itemImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={steps[0].itemImage}
                      alt={steps[0].itemName}
                      className="aspect-[4/3] w-12 shrink-0 rounded-md border border-gray-200 object-cover"
                    />
                  ) : (
                    <span className="w-12 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-gray-900">
                      {steps[0].itemName}
                      <span className="font-normal text-gray">
                        {' · '}
                        {steps[0].measureText}
                      </span>
                    </p>
                    <ul className="mt-0.5 space-y-0.5">
                      {steps.map((step) => (
                        <li
                          key={step.id}
                          className="flex items-center gap-2 text-xs text-gray-700"
                        >
                          <span
                            className={`size-2 shrink-0 rounded-full ${STATUS_DOT[step.status] ?? 'bg-gray-400'}`}
                          />
                          <span className="font-mono text-gray">
                            {step.code}
                          </span>
                          <span className="truncate">
                            {step.sector} · {taskStatusBadge(step).text}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              ))}
              {hidden > 0 && (
                <li className="text-xs text-gray">
                  {hidden === 1
                    ? '1 etapa fora do seu acesso.'
                    : `${hidden} etapas fora do seu acesso.`}
                </li>
              )}
            </ul>
          )}
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  )
}
