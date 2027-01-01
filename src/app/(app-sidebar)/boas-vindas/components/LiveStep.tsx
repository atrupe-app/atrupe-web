'use client'

// Começar a valer (31/12/2026): a série padrão deixa de ser a de treino, e a
// pessoa decide se apaga ou guarda o que testou. Apagar é a mesma limpeza da
// tela de Séries de venda.

import { useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { IconLock } from '@tabler/icons-react'
import { toast } from 'sonner'

import { getItem } from '@/actions/_cruds'
import { goLive } from '@/actions/account-setup'
import { stepInfo } from '@/components/account-setup/steps'
import { RadioCard } from '@/components/common/radio-card'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { RadioGroup } from '@/components/ui/radio-group'
import { Skeleton } from '@/components/ui/skeleton'
import { ACCOUNT_SETUP_KEY } from '@/hooks/useAccountSetup'
import { useMoney } from '@/hooks/useMoney'
import { usePlanErrorToast } from '@/hooks/usePlanErrorToast'
import { useRouter } from '@/hooks/useRouter'
import type { SetupTraining } from '@/types/account-setup'
import { Answer, Panel, Question, ReviewCard, Say, StepError } from './pieces'
import { Shell } from './Shell'
import { useSideChat } from './SideChat'
import { plural } from './units'
import { useWelcome } from './welcome-context'

type Choice = 'delete' | 'keep'

export function LiveStep() {
  const router = useRouter()
  const { steps, leave, later } = useWelcome()
  const { notifyActionError } = usePlanErrorToast()
  const { thread, foot } = useSideChat()
  const [choice, setChoice] = useState<Choice | null>(null)
  const [applying, setApplying] = useState(false)

  const { data, isLoading, refetch } = useQuery({
    queryKey: [ACCOUNT_SETUP_KEY, 'training'],
    queryFn: async () => {
      const res = await getItem({ route: '/account-setup/training' })
      return res.success && typeof res.data?.quotations === 'number'
        ? (res.data as SetupTraining)
        : null
    },
    // O treino muda pelas telas: aqui vale sempre o de agora
    staleTime: 0,
    gcTime: 0,
    refetchInterval: false,
    refetchOnWindowFocus: false,
    retry: false,
  })

  const apply = async (training: Choice) => {
    setApplying(true)
    const res = await goLive(training)
    setApplying(false)
    if (!res.success) {
      notifyActionError(res)
      return
    }
    toast.success('Pronto. Os próximos orçamentos já são de verdade.')
    leave(res.data)
  }

  if (steps.live.done && !applying) {
    return (
      <Shell label="Último passo" current="live" foot={foot}>
        <Question title="A conta já está valendo." />
        <Say>
          Os próximos orçamentos saem na série{' '}
          <strong className="font-semibold">{steps.live.series}</strong>.
        </Say>
        <Button
          type="button"
          className="self-start max-lg:h-11 max-lg:self-stretch"
          onClick={later}
        >
          Ir para o painel
        </Button>
        {thread}
      </Shell>
    )
  }

  if (isLoading || !data) {
    return (
      <Shell label="Último passo" current="live">
        <Answer>Começar a valer</Answer>
        {isLoading ? (
          <Skeleton aria-label="Carregando" className="h-44 w-full" />
        ) : (
          <StepError
            message="Não consegui conferir o treino agora."
            onRetry={refetch}
          />
        )}
      </Shell>
    )
  }

  if (!data.series) {
    return (
      <Shell label="Último passo" current="live" foot={foot}>
        <Question
          title="A conta só tem a série de treino."
          text="Crie uma série de venda e volte aqui para começar a valer."
        />
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            className="max-lg:h-11"
            onClick={() => router.push(stepInfo('live').path)}
          >
            Abrir Séries de venda
          </Button>
          <Button
            type="button"
            variant="neutralGhost"
            className="max-lg:h-11"
            onClick={later}
          >
            Continuar depois
          </Button>
        </div>
        {thread}
      </Shell>
    )
  }

  const trained = data.quotations + data.orders + data.financial > 0
  const chosen = choice ?? data.suggestion

  return (
    <Shell label="Último passo" current="live" foot={foot}>
      <Answer>Começar a valer</Answer>
      <Say>
        Os próximos orçamentos vão sair na série{' '}
        <strong className="font-semibold">{data.series}</strong>.{' '}
        {trained && (
          <span>Falta decidir o que fazer com o que está no treino.</span>
        )}
      </Say>
      <ReviewCard
        title="Sair do treino"
        confirmLabel="Começar a valer"
        onConfirm={() => apply(trained ? chosen : 'keep')}
        confirming={applying}
        cancelLabel="Continuar treinando"
        onCancel={later}
        reversible
      >
        {trained && (
          <RadioGroup
            aria-label="O que fazer com o treino"
            className="grid gap-3 lg:grid-cols-2"
            value={chosen}
            disabled={applying}
            onValueChange={(value) => setChoice(value as Choice)}
          >
            <TrainingOption value="delete" title="Apagar o que é treino">
              <TrainingSummary training={data} />
              <span className="pt-0.5 text-xs text-error-700">
                Não dá para desfazer.
              </span>
            </TrainingOption>
            <TrainingOption value="keep" title="Guardar o treino">
              <span className="text-pretty text-sm text-gray-600">
                {data.quotations === 1
                  ? `O orçamento continua na lista, marcado com a série ${steps.live.series ?? 'Treinamento'}.`
                  : `Os orçamentos continuam na lista, marcados com a série ${steps.live.series ?? 'Treinamento'}.`}
              </span>
            </TrainingOption>
          </RadioGroup>
        )}
        <Panel className="flex items-center gap-2.5 px-3 py-2.5">
          <Icon icon={IconLock} className="shrink-0 text-gray-600" />
          <p className="text-sm text-gray-700">
            Produtos, preços, clientes, equipe e dados da empresa ficam como
            estão.
          </p>
        </Panel>
      </ReviewCard>
      {thread}
    </Shell>
  )
}

function TrainingOption({
  value,
  title,
  children,
}: {
  value: Choice
  title: string
  children: ReactNode
}) {
  return (
    <RadioCard
      value={value}
      size="sm"
      containerClassName="gap-2.5 p-3 shadow-none hover:bg-white has-[[data-state=checked]]:bg-white"
    >
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 font-normal">
        <span className="text-sm font-semibold text-gray-800">{title}</span>
        {children}
      </span>
    </RadioCard>
  )
}

/** "1 orçamento, de R$ 254,40. Não há ordem de serviço nem lançamento…" */
function TrainingSummary({ training }: { training: SetupTraining }) {
  const money = useMoney()
  const { quotations, value, orders, financial } = training
  const count = plural(quotations, 'orçamento', 'orçamentos')

  return (
    <span className="text-pretty text-sm text-gray-600">
      {quotations > 0 &&
        (value === null
          ? `${count}. `
          : quotations === 1
            ? `${count}, de ${money(value)}. `
            : `${count}, somando ${money(value)}. `)}
      {orders + financial === 0 ? (
        <span>Não há ordem de serviço nem lançamento no financeiro.</span>
      ) : (
        <span>
          Junto vão{' '}
          {[
            orders && plural(orders, 'ordem de serviço', 'ordens de serviço'),
            financial &&
              plural(
                financial,
                'lançamento no financeiro',
                'lançamentos no financeiro',
              ),
          ]
            .filter(Boolean)
            .join(' e ')}
          .
        </span>
      )}
    </span>
  )
}
