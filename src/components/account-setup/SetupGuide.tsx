'use client'

// A configuração inicial no botão do assistente (31/12/2026): o anel com o
// progresso, o balão do próximo passo e a lista dos seis dentro da janela.

import { useEffect, useState } from 'react'
import { IconRobot } from '@tabler/icons-react'

import { AssistantBalloon } from '@/components/ai/AssistantBalloon'
import { Button } from '@/components/ui/button'
import { FeaturedIcon } from '@/components/ui/featured-icon'
import { cn } from '@/lib/utils'
import type {
  SetupProgress,
  SetupStep,
  SetupSteps,
} from '@/types/account-setup'
import { SetupBar, StepDot, StepResult } from './StepParts'
import { SETUP_STEPS, stepInfo, welcomePath } from './steps'

const RING_RADIUS = 32
const RING_LENGTH = 2 * Math.PI * RING_RADIUS

/** O anel em volta do botão, com quantos passos já foram. */
export function SetupRing({ done, total }: { done: number; total: number }) {
  return (
    <span
      role="img"
      aria-label={`${done} de ${total} passos prontos`}
      className="pointer-events-none absolute inset-0"
    >
      <svg
        aria-hidden="true"
        width="68"
        height="68"
        viewBox="0 0 68 68"
        fill="none"
        className="absolute -left-1.5 -top-1.5 max-w-none -rotate-90"
      >
        <circle
          cx="34"
          cy="34"
          r={RING_RADIUS}
          strokeWidth="4"
          className="stroke-[var(--surface)]"
        />
        <circle
          cx="34"
          cy="34"
          r={RING_RADIUS}
          strokeWidth="3"
          className="stroke-brand-200"
        />
        {done > 0 && (
          <circle
            cx="34"
            cy="34"
            r={RING_RADIUS}
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={`${(RING_LENGTH * done) / total} ${RING_LENGTH}`}
            className="stroke-brand-700"
          />
        )}
      </svg>
      <span
        aria-hidden="true"
        className="absolute -right-2.5 -top-3 rounded-full border border-gray-200 bg-white px-[7px] py-px text-xs font-semibold text-gray-800 shadow-sm"
      >
        {done}/{total}
      </span>
    </span>
  )
}

const SHOWN_KEY = 'atrupe:balao-boas-vindas'

const todayKey = (step: SetupStep) =>
  `${step}:${new Date().toLocaleDateString('pt-BR')}`

// O navegador pode recusar a guarda: aí o balão volta na próxima página
const wasShown = (step: SetupStep) => {
  try {
    return localStorage.getItem(SHOWN_KEY) === todayKey(step)
  } catch {
    return false
  }
}

/** O próximo passo, uma vez por dia, ao lado do botão. */
export function SetupBalloon({
  setup,
  next,
  onStart,
  onList,
}: {
  setup: SetupProgress
  next: SetupStep
  onStart: () => void
  onList: () => void
}) {
  const [closed, setClosed] = useState(() => wasShown(next))
  const { heading, caption } = stepInfo(next)

  useEffect(() => {
    try {
      localStorage.setItem(SHOWN_KEY, todayKey(next))
    } catch {
      // Sem a guarda, só a repetição
    }
  }, [next])

  if (closed) return null

  return (
    <AssistantBalloon
      signature={next}
      title={heading}
      onClose={() => setClosed(true)}
      actions={
        <>
          <Button type="button" size="sm" onClick={onStart}>
            Fazer agora
          </Button>
          <Button
            type="button"
            size="sm"
            variant="neutralGhost"
            onClick={onList}
          >
            Ver os passos
          </Button>
        </>
      }
    >
      <p className="mt-0.5 text-xs text-gray-600">{caption}</p>
      <SetupBar
        done={setup.done}
        total={setup.total}
        className="-mr-8 mt-2.5"
      />
    </AssistantBalloon>
  )
}

/** Os seis passos, na conversa "Boas-vindas" do assistente. */
export function SetupList({
  setup,
  steps,
  ai,
  onOpen,
}: {
  setup: SetupProgress
  steps: SetupSteps
  // A IA responde nesta conta agora
  ai: boolean
  onOpen: (href: string) => void
}) {
  const { done, total, next } = setup

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <FeaturedIcon Icon={IconRobot} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-gray-800">
            {next ? (
              <>
                {done
                  ? 'Vamos continuar de onde paramos'
                  : 'Vamos preparar a sua conta'}
              </>
            ) : (
              'A sua conta está pronta'
            )}
          </p>
          <p className="text-xs text-gray-600">
            {next ? (
              <>
                {done} de {total} prontos. Eu confiro nos dados da conta: o que
                você fizer pelas telas também conta.
              </>
            ) : (
              <>Para mudar alguma coisa, é só abrir o passo.</>
            )}
          </p>
        </div>
      </div>
      <ol className="divide-y divide-gray-100 overflow-hidden rounded-lg border border-gray-200 bg-white">
        {SETUP_STEPS.map(({ step, title, text, plain }, index) => {
          const ready = steps[step].done
          const current = step === next
          return (
            <li
              key={step}
              aria-current={current ? 'step' : undefined}
              className={cn(
                'flex min-h-[52px] items-center gap-3 px-3 py-1.5 max-sm:flex-wrap',
                current && 'bg-brand-50',
              )}
            >
              <StepDot number={index + 1} done={ready} current={current} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span
                  className={cn(
                    'text-sm text-gray-800',
                    current ? 'font-semibold' : 'font-medium',
                  )}
                >
                  {title}
                </span>
                <span className="text-xs text-gray-600">
                  {ready ? (
                    <StepResult step={step} steps={steps} />
                  ) : (
                    (!ai && plain?.text) || text
                  )}
                </span>
              </span>
              <StepAction
                step={step}
                steps={steps}
                current={current}
                onOpen={onOpen}
              />
            </li>
          )
        })}
      </ol>
    </div>
  )
}

/** O que dá para fazer num passo da lista. */
function StepAction({
  step,
  steps,
  current,
  onOpen,
}: {
  step: SetupStep
  steps: SetupSteps
  current: boolean
  onOpen: (href: string) => void
}) {
  if (!steps[step].done) {
    return (
      <Button
        type="button"
        size="sm"
        variant={current ? 'default' : 'neutralOutline'}
        onClick={() => onOpen(welcomePath(step))}
      >
        Fazer agora
      </Button>
    )
  }

  const { pending } = steps.prices
  const review = step === 'prices' && pending > 0
  // A série em que a conta já vale muda na tela das séries
  const href =
    step === 'live'
      ? stepInfo(step).path
      : welcomePath(step, step === 'prices' ? 'lista=1' : undefined)

  return (
    <Button
      type="button"
      size="sm"
      variant="neutralGhost"
      onClick={() => onOpen(href)}
    >
      {review ? (
        <>
          {pending === 1
            ? 'Conferir o que falta'
            : `Conferir os outros ${pending}`}
        </>
      ) : (
        <>{step === 'quotation' ? 'Abrir' : 'Mudar'}</>
      )}
    </Button>
  )
}
