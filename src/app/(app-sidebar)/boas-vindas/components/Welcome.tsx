'use client'

// A conversa de boas-vindas (31/12/2026): no primeiro acesso, o assistente
// prepara a conta com cinco perguntas e tira a empresa do treino no fim. O
// passo fica no endereço (?passo=precos), então o voltar do navegador volta
// uma pergunta. Nada é gravado antes de a pessoa confirmar, e o que ficou
// pronto a API confere nos dados da conta.

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useSearchParams } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { toast } from 'sonner'

import { openAccountSetup, skipSetupStep } from '@/actions/account-setup'
import {
  QUESTIONS,
  SETUP_STEPS,
  welcomePath,
} from '@/components/account-setup/steps'
import { Heading } from '@/components/ui/typography'
import { Skeleton } from '@/components/ui/skeleton'
import { HOME_PAGE, WELCOME_PAGE } from '@/config/routes'
import { useAccountSetup } from '@/hooks/useAccountSetup'
import { useAiAccess } from '@/hooks/useAiAccess'
import { PHONE_QUERY, useMediaQuery } from '@/hooks/useMediaQuery'
import { useRouter } from '@/hooks/useRouter'
import type {
  SetupProgress,
  SetupStep,
  SetupSteps,
} from '@/types/account-setup'
import { Arrival } from './Arrival'
import { BusinessStep } from './BusinessStep'
import { Closing } from './Closing'
import { CompanyStep } from './CompanyStep'
import { LiveStep } from './LiveStep'
import { LogoStep } from './LogoStep'
import { StepError } from './pieces'
import { PricesStep } from './PricesStep'
import { QuotationStep } from './QuotationStep'
import {
  WelcomeContext,
  type WelcomeContextValue,
  type WelcomeView,
} from './welcome-context'

const CLOSING_PARAM = 'fim'

const TODO = { done: false, skipped: false }
// A conta de antes da conversa, enquanto a pessoa não começa
const NO_STEPS: SetupSteps = {
  business: { ...TODO, sectors: 0, products: 0 },
  prices: { ...TODO, priced: 0, pending: 0 },
  company: { ...TODO, name: null, withoutCnpj: false },
  logo: TODO,
  quotation: { ...TODO, quotation: null },
  live: { ...TODO, series: null },
}

const pathOf = (view: WelcomeView) =>
  view === 'arrival'
    ? WELCOME_PAGE
    : view === 'closing'
      ? `${WELCOME_PAGE}?passo=${CLOSING_PARAM}`
      : welcomePath(view)

/** A pergunta depois desta: o que foi pulado não volta sozinho. */
function nextOf(steps: SetupSteps, current?: SetupStep): WelcomeView {
  const from = current ? QUESTIONS.indexOf(current) + 1 : 0
  const order = [...QUESTIONS.slice(from), ...QUESTIONS.slice(0, from)]
  return (
    order.find(
      (step) => step !== current && !steps[step].done && !steps[step].skipped,
    ) ?? 'closing'
  )
}

function viewOf(param: string | null, steps: SetupSteps | null): WelcomeView {
  if (param === CLOSING_PARAM) return 'closing'
  const asked = SETUP_STEPS.find((item) => item.param === param)
  if (asked) return asked.step
  if (!steps || (!steps.business.done && !steps.business.skipped)) {
    return 'arrival'
  }
  return nextOf(steps)
}

export function Welcome() {
  const router = useRouter()
  const param = useSearchParams().get('passo')
  const { data: session } = useSession()
  const phone = useMediaQuery(PHONE_QUERY)
  const { access, isLoading: loadingAccess } = useAiAccess()
  const { setup, isLoading, isFetching, refetch, save } = useAccountSetup({
    full: true,
  })

  const [note, setNote] = useState<ReactNode>(null)
  const [starting, setStarting] = useState(false)
  const [skipping, setSkipping] = useState(false)
  const chat = useRef<string>()

  const steps = setup?.steps ?? null
  const view = viewOf(param, steps)

  const open = useCallback((next: WelcomeView, text: ReactNode = null) => {
    setNote(text)
    window.history.pushState(null, '', pathOf(next))
  }, [])

  // A linha nasce com a conta; a de antes da conversa ganha a sua aqui
  const start = useCallback(async () => {
    setStarting(true)
    const res = await openAccountSetup()
    setStarting(false)
    if (!res.success) {
      toast.error(res.message)
      return null
    }
    save(res.data)
    return res.data
  }, [save])

  // O endereço de um passo, numa conta que ainda não tinha começado
  const startedByLink = useRef(false)
  useEffect(() => {
    if (!setup || setup.steps || !param || startedByLink.current) return
    startedByLink.current = true
    start().then((progress) => {
      // Não começou: a chegada tem o botão para tentar de novo
      if (!progress) window.history.replaceState(null, '', WELCOME_PAGE)
    })
  }, [setup, param, start])

  // Sem o passo no endereço, uma conferência de fundo trocaria a pergunta
  useEffect(() => {
    if (!param && steps && !isFetching && view !== 'arrival') {
      window.history.replaceState(null, '', pathOf(view))
    }
  }, [param, steps, isFetching, view])

  const value = useMemo<WelcomeContextValue | null>(() => {
    if (!setup) return null
    const now = steps ?? NO_STEPS
    const step = view === 'arrival' || view === 'closing' ? undefined : view
    const name = session?.user?.name?.trim() ?? ''

    return {
      setup,
      steps: now,
      phone,
      ai: access.enabled,
      firstName: name.split(' ')[0],
      seller: name,
      company: session?.company?.name?.trim() || 'sua empresa',
      note,
      later: () => router.push(HOME_PAGE),
      go: (next) => open(next),
      finish: async (progress, text) => {
        const fresh: SetupProgress | null =
          progress ?? (await refetch()).data ?? null
        if (fresh) save(fresh)
        open(nextOf(fresh?.steps ?? now, step), text)
      },
      leave: (progress) => {
        save(progress)
        router.push(HOME_PAGE)
      },
      skip: async (skipped, withoutCnpj) => {
        setSkipping(true)
        const res = await skipSetupStep(skipped, withoutCnpj)
        setSkipping(false)
        if (!res.success) {
          toast.error(res.message)
          return
        }
        save(res.data)
        open(nextOf(res.data.steps ?? now, skipped))
      },
      skipping,
      chat,
    }
  }, [
    setup,
    steps,
    view,
    phone,
    access.enabled,
    session?.user?.name,
    session?.company?.name,
    note,
    skipping,
    router,
    open,
    refetch,
    save,
  ])

  if (isLoading || loadingAccess || (value && !steps && param)) {
    return (
      <div aria-label="Carregando" className="max-w-[1200px] space-y-5">
        <Heading as="h1">Boas-vindas</Heading>
        <Skeleton className="h-[60vh] w-full rounded-xl" />
      </div>
    )
  }

  if (!value) {
    return (
      <div className="max-w-[1200px] space-y-5">
        <Heading as="h1">Boas-vindas</Heading>
        <StepError
          message="Não consegui carregar a configuração da conta agora."
          onRetry={refetch}
        />
      </div>
    )
  }

  return (
    <WelcomeContext.Provider value={value}>
      {view === 'arrival' && (
        <Arrival
          starting={starting}
          onStart={async () => {
            const progress = steps ? setup : await start()
            if (progress) open('business')
          }}
        />
      )}
      {view === 'business' && <BusinessStep />}
      {view === 'prices' && <PricesStep />}
      {view === 'company' && <CompanyStep />}
      {view === 'logo' && <LogoStep />}
      {view === 'quotation' && <QuotationStep />}
      {view === 'closing' && <Closing />}
      {view === 'live' && <LiveStep />}
    </WelcomeContext.Provider>
  )
}
