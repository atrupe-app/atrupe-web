'use client'

// A moldura das telas de boas-vindas (31/12/2026). Na tela larga, a conversa
// à esquerda e os seis passos à direita. No celular, uma pergunta por tela,
// por cima do sistema: os passos viram a barra do topo, e o botão de seguir
// fica no pé.

import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { IconRobot } from '@tabler/icons-react'

import { SETUP_STEPS } from '@/components/account-setup/steps'
import {
  SetupBar,
  StepDot,
  StepResult,
} from '@/components/account-setup/StepParts'
import { HelpButton } from '@/components/common/HelpButton'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { Heading } from '@/components/ui/typography'
import { cn } from '@/lib/utils'
import type { SetupStep } from '@/types/account-setup'
import { useWelcome } from './welcome-context'

/** O robô num círculo, no alto da conversa. */
export function RobotMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600',
        className,
      )}
    >
      <Icon icon={IconRobot} size="sm" />
    </span>
  )
}

export function Shell({
  label,
  current,
  screen,
  foot,
  children,
}: {
  // "Pergunta 1 de 5"
  label: ReactNode
  current?: SetupStep
  // A tela dentro do passo: quando muda, a leitura começa do topo
  screen?: string
  foot?: ReactNode
  children: ReactNode
}) {
  const { setup, phone, ai, later } = useWelcome()
  const top = useRef<HTMLDivElement>(null)

  useEffect(() => {
    top.current?.scrollIntoView({ block: 'start' })
  }, [screen])

  if (phone) {
    return createPortal(
      <div className="app-ground fixed inset-0 z-50 flex h-[100dvh] flex-col">
        <header className="shrink-0 space-y-2 border-b border-gray-200 bg-white px-4 py-3.5">
          <div className="flex items-center gap-2">
            <RobotMark />
            <p className="min-w-0 flex-1 text-sm font-semibold text-gray-800">
              {label}
            </p>
            <Button
              type="button"
              variant="neutralGhost"
              className="-my-2 -mr-2 h-11 px-2"
              onClick={later}
            >
              Continuar depois
            </Button>
          </div>
          <SetupBar done={setup.done} total={setup.total} />
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto">
          <div ref={top} className="flex min-h-full flex-col gap-4 p-4">
            {children}
          </div>
        </main>
        {foot && (
          <div className="shrink-0 border-t border-gray-200 bg-white px-4 py-3">
            {foot}
          </div>
        )}
      </div>,
      document.body,
    )
  }

  return (
    // A margem negativa desfaz o respiro que o layout deixa para o botão
    // flutuante (pb-24), que não aparece aqui: a conversa vai até o pé da tela
    <div
      ref={top}
      className="-mb-24 flex min-h-[calc(100%+6rem)] max-w-[1200px] scroll-mt-6 flex-col gap-5 pb-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <Heading as="h1">Boas-vindas</Heading>
        <div className="flex items-center gap-3">
          <Button type="button" variant="neutralOutline" onClick={later}>
            Continuar depois
          </Button>
          <HelpButton />
        </div>
      </div>
      <div className="flex flex-1 gap-6">
        <section
          aria-label="Conversa com o assistente"
          className="flex min-w-0 flex-1 flex-col overflow-clip rounded-xl border border-gray-200 bg-gray-50 shadow-xs"
        >
          <div className="border-b border-gray-200 bg-white px-5 py-3">
            <div className="flex items-center gap-2.5">
              <RobotMark />
              <p className="min-w-0 flex-1 text-sm font-semibold text-gray-800">
                {ai ? 'Assistente IA' : 'Assistente do Atrupe'}
              </p>
              <span className="text-xs text-gray-600">{label}</span>
            </div>
            {/* Sem espaço para a lista ao lado, fica a barra */}
            <SetupBar
              done={setup.done}
              total={setup.total}
              className="mt-3 xl:hidden"
            />
          </div>
          <div className="flex flex-1 flex-col gap-4 p-5">{children}</div>
          {foot && (
            // O respiro do layout (pb-24) fica fora da área em que a barra
            // gruda: sem o -bottom-24 ela para antes do pé da tela
            <div className="sticky -bottom-24 z-10 border-t border-gray-200 bg-white px-4 py-3">
              {foot}
            </div>
          )}
        </section>
        <StepsPanel current={current} />
      </div>
    </div>
  )
}

/** Os seis passos, ao lado da conversa. Clicar num deles abre a pergunta. */
function StepsPanel({ current }: { current?: SetupStep }) {
  const { setup, steps, go } = useWelcome()

  return (
    <section
      aria-label="Passos da configuração"
      className="sticky top-0 hidden w-[312px] shrink-0 flex-col gap-3.5 self-start rounded-xl border border-gray-200 bg-white px-4 py-5 shadow-xs xl:flex"
    >
      <div className="flex items-baseline justify-between px-2">
        <h2 className="text-base font-semibold text-gray-800">A sua conta</h2>
        <span className="text-sm text-gray-600">
          {setup.done} de {setup.total} prontos
        </span>
      </div>
      <SetupBar done={setup.done} total={setup.total} className="px-2" />
      <ol className="space-y-0.5">
        {SETUP_STEPS.map(({ step, title }, index) => {
          const { done } = steps[step]
          const now = step === current
          return (
            <li key={step}>
              <button
                type="button"
                aria-current={now ? 'step' : undefined}
                onClick={() => go(step)}
                className={cn(
                  'flex min-h-12 w-full items-center gap-3 rounded-lg px-2 py-1 text-left transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-900',
                  now ? 'bg-brand-50' : 'hover:bg-gray-50',
                )}
              >
                <StepDot number={index + 1} done={done} current={now} />
                <span className="flex min-w-0 flex-col">
                  <span
                    className={cn(
                      'text-sm',
                      now ? 'font-semibold' : 'font-medium',
                      done || now ? 'text-gray-800' : 'text-gray-600',
                    )}
                  >
                    {title}
                  </span>
                  {done ? (
                    <span className="truncate text-xs text-gray-600">
                      <StepResult step={step} steps={steps} />
                    </span>
                  ) : (
                    now && <span className="text-xs text-brand-700">Agora</span>
                  )}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
      {setup.done < setup.total && (
        <p className="px-2 text-xs text-gray-600">
          Pode parar quando quiser. O que você já aplicou fica gravado.
        </p>
      )}
    </section>
  )
}
