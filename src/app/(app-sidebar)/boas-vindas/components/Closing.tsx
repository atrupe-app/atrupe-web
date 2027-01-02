'use client'

// O fechamento das cinco perguntas (31/12/2026): o que ficou pronto, o
// primeiro orçamento para imprimir ou abrir, e a escolha entre começar a
// valer e treinar mais.

import type { ReactNode } from 'react'
import { IconBolt, IconSchool } from '@tabler/icons-react'

import { QUESTIONS, stepInfo } from '@/components/account-setup/steps'
import { Button } from '@/components/ui/button'
import { Icon, type IconComponentType } from '@/components/ui/icon'
import type { SetupStep } from '@/types/account-setup'
import { DoneLine, Question, Say } from './pieces'
import { QuotationRow } from './QuotationRow'
import { Shell } from './Shell'
import { useSideChat } from './SideChat'
import { useWelcome } from './welcome-context'

const GAINS: Partial<Record<SetupStep, string>> = {
  business: 'produtos',
  prices: 'preços',
  logo: 'a marca na proposta',
  quotation: 'o primeiro orçamento',
}

/** "produtos, preços e a marca na proposta". */
const listOf = (items: string[]) =>
  items.length < 2
    ? (items[0] ?? '')
    : `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}`

export function Closing() {
  const { steps, note, firstName, company, go, later } = useWelcome()
  const { thread, foot } = useSideChat({
    placeholder: 'Pergunte o que quiser: como imprimo, como convido a equipe',
  })

  const answered = QUESTIONS.filter((step) => steps[step].done)
  const missing = QUESTIONS.filter((step) => !steps[step].done)
  const gains = answered.flatMap((step) => GAINS[step] ?? [])
  const { quotation } = steps.quotation
  const training = steps.live.series ?? 'Treinamento'

  return (
    <Shell
      label={`${answered.length} de ${QUESTIONS.length} respondidas`}
      current="live"
      foot={foot}
    >
      {note && <DoneLine>{note}</DoneLine>}
      <Question
        title={firstName ? `Pronto, ${firstName}.` : 'Pronto.'}
        text={
          gains.length
            ? `A ${company} já tem ${listOf(gains)}.`
            : 'As perguntas ficam aqui para quando você quiser responder.'
        }
      />
      {missing.length > 0 && (
        <Say>
          Ficou para depois:{' '}
          {listOf(missing.map((step) => stepInfo(step).label))}. Você retoma
          quando quiser, pelo painel.
        </Say>
      )}
      {quotation && <QuotationRow quotation={quotation} />}
      {steps.live.done ? (
        <>
          <Say>
            Os próximos orçamentos já saem na série{' '}
            <strong className="font-semibold">{steps.live.series}</strong>.
          </Say>
          <Button
            type="button"
            className="self-start max-lg:h-11 max-lg:self-stretch"
            onClick={later}
          >
            Ir para o painel
          </Button>
        </>
      ) : (
        <>
          <Say>
            {quotation ? (
              <>
                Ele está na série{' '}
                <strong className="font-semibold">
                  {quotation.series ?? training}
                </strong>
                , separada para você testar sem medo.
              </>
            ) : (
              <>
                Os orçamentos saem na série{' '}
                <strong className="font-semibold">{training}</strong>, separada
                para você testar sem medo.
              </>
            )}{' '}
            O que você quer fazer agora?
          </Say>
          <ul className="grid gap-3 lg:grid-cols-2">
            <Path
              icon={IconBolt}
              title="Começar a valer"
              text="Os próximos orçamentos já são de verdade, e você escolhe se apaga o treino."
            >
              <Button
                type="button"
                className="max-lg:h-11 max-lg:w-full"
                onClick={() => go('live')}
              >
                Começar a valer
              </Button>
            </Path>
            <Path
              icon={IconSchool}
              title="Treinar mais um pouco"
              text="Faça quantos orçamentos quiser. O último passo fica esperando no painel."
            >
              <Button
                type="button"
                variant="neutralOutline"
                className="max-lg:h-11 max-lg:w-full"
                onClick={later}
              >
                Ir para o painel
              </Button>
            </Path>
          </ul>
        </>
      )}
      {thread}
    </Shell>
  )
}

function Path({
  icon,
  title,
  text,
  children,
}: {
  icon: IconComponentType
  title: string
  text: string
  children: ReactNode
}) {
  return (
    <li className="flex flex-col gap-3 rounded-lg border border-gray-200 bg-white p-4">
      <Icon icon={icon} size="lg" className="text-brand-600" />
      <div className="flex flex-1 flex-col gap-0.5">
        <h3 className="text-base font-semibold text-gray-800">{title}</h3>
        <p className="text-pretty text-sm text-gray-600">{text}</p>
      </div>
      <div className="flex">{children}</div>
    </li>
  )
}
