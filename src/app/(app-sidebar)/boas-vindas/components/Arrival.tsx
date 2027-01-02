'use client'

// A chegada: o que vai acontecer, quanto leva e o que é bom ter à mão. No
// primeiro acesso, toma o lugar do Academy, que segue a um clique.

import {
  IconArrowRight,
  IconCircleCheck,
  IconMessage2,
  IconRobot,
  IconSparkles,
} from '@tabler/icons-react'

import { HelpButton } from '@/components/common/HelpButton'
import { Button } from '@/components/ui/button'
import { FeaturedIcon } from '@/components/ui/featured-icon'
import { Icon } from '@/components/ui/icon'
import { useRouter } from '@/hooks/useRouter'
import { Panel } from './pieces'
import { Shell } from './Shell'
import { useWelcome } from './welcome-context'

const HOW = [
  {
    icon: IconMessage2,
    title: 'Você responde',
    text: 'Clicando, escrevendo, falando ou com uma foto.',
    // No celular
    caption: 'Tocando, falando ou com uma foto.',
    // Sem a IA nesta conta, as respostas são só nos campos
    hint: 'Clicando e preenchendo o que faltar.',
  },
  {
    icon: IconSparkles,
    title: 'Eu monto',
    text: 'Setores, produtos, preços e a proposta com a sua logo.',
    caption: 'Setores, produtos, preços e proposta.',
    hint: 'Setores, produtos, preços e a proposta com a sua logo.',
  },
  {
    icon: IconCircleCheck,
    title: 'Você confere',
    text: 'Nada é gravado antes de você clicar em Aplicar.',
    caption: 'Nada é gravado antes de você aplicar.',
    hint: 'Nada é gravado antes de você clicar em Aplicar.',
  },
]

export function Arrival({
  onStart,
  starting,
}: {
  onStart: () => void
  starting: boolean
}) {
  const router = useRouter()
  const { phone, ai, firstName, company, later } = useWelcome()

  if (phone) {
    return (
      // Fica dentro do sistema, com o menu: só as perguntas tomam a tela toda.
      // A margem negativa desfaz o respiro do layout (pb-24): os botões ficam
      // no pé, à mão do polegar
      <div className="relative -mb-24 flex min-h-[calc(100%+6rem)] flex-col gap-6 pb-6 pt-1">
        <div className="absolute right-0 top-0">
          <HelpButton />
        </div>
        <div className="flex flex-col items-center gap-3 text-center">
          <FeaturedIcon Icon={IconRobot} size="lg" />
          <h1 className="text-balance text-2xl font-semibold text-gray-800">
            {firstName ? `Olá, ${firstName}.` : 'Olá.'} Vamos preparar o Atrupe
            para a {company}?
          </h1>
          <p className="text-pretty text-base text-gray-600">
            São cinco perguntas, uns dez minutos. No fim, o primeiro orçamento
            está pronto.
          </p>
        </div>
        <Panel>
          <ul className="divide-y divide-gray-100">
            {HOW.map(({ icon, title, caption, hint }) => (
              <li key={title} className="flex items-center gap-3.5 px-4 py-3.5">
                <Icon icon={icon} size="lg" className="text-brand-600" />
                <span className="flex flex-col">
                  <span className="text-sm font-semibold text-gray-800">
                    {title}
                  </span>
                  <span className="text-sm text-gray-600">
                    {ai ? caption : hint}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </Panel>
        <p className="text-pretty text-center text-sm text-gray-600">
          Se tiver à mão, separe a tabela de preços, o CNPJ e a logo.
        </p>
        <div className="mt-auto flex flex-col items-center gap-5">
          <Button
            type="button"
            className="h-12 w-full text-base"
            isLoading={starting}
            onClick={onStart}
          >
            Vamos começar
            <Icon icon={IconArrowRight} />
          </Button>
          <Button
            type="button"
            variant="neutralGhost"
            className="h-11"
            onClick={later}
          >
            Continuar depois
          </Button>
        </div>
      </div>
    )
  }

  return (
    <Shell label="Leva uns dez minutos">
      <div className="flex flex-1 flex-col items-center justify-center gap-7 px-5 text-center">
        <div className="flex flex-col items-center gap-3">
          <FeaturedIcon Icon={IconRobot} size="lg" />
          <h2 className="text-balance text-2xl font-semibold text-gray-800">
            {firstName ? `Olá, ${firstName}.` : 'Olá.'} Vamos preparar o Atrupe
            para a {company}?
          </h2>
          <p className="max-w-[590px] text-pretty text-base text-gray-600">
            São cinco perguntas. No fim, os produtos estão no cadastro, os que
            mais saem já têm o seu preço, e o primeiro orçamento está pronto.
          </p>
        </div>
        <ul className="grid w-full grid-cols-3 gap-3">
          {HOW.map(({ icon, title, text, hint }) => (
            <li
              key={title}
              className="flex flex-col gap-2 rounded-lg border border-gray-200 bg-white p-4 text-left"
            >
              <Icon icon={icon} size="lg" className="text-brand-600" />
              <span className="flex flex-col gap-0.5">
                <span className="text-sm font-semibold text-gray-800">
                  {title}
                </span>
                <span className="text-sm text-gray-600">
                  {ai ? text : hint}
                </span>
              </span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button
            type="button"
            size="lg"
            RightIcon={IconArrowRight}
            isLoading={starting}
            onClick={onStart}
          >
            Vamos começar
          </Button>
          <Button
            type="button"
            size="lg"
            variant="neutralGhost"
            onClick={() => router.push('/academy/start')}
          >
            Prefiro ver os vídeos do Academy
          </Button>
        </div>
        <p className="text-xs text-gray-600">
          Se tiver à mão, separe a tabela de preços, o CNPJ e a logo. O que
          faltar fica para depois.
        </p>
      </div>
    </Shell>
  )
}
