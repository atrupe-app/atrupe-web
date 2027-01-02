'use client'

// A configuração inicial no painel (31/12/2026): o próximo passo e os seis,
// até a conta ficar pronta. Depois do último, o cartão diz o que mudou e o que
// dá para fazer em seguida, até a pessoa fechar.

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import {
  IconCheck,
  IconChevronDown,
  IconChevronRight,
  IconChevronUp,
  IconFileInvoice,
  IconRobot,
  IconTableImport,
  IconUsers,
} from '@tabler/icons-react'
import { toast } from 'sonner'

import { closeAccountSetup } from '@/actions/account-setup'
import { Button } from '@/components/ui/button'
import { FeaturedIcon } from '@/components/ui/featured-icon'
import { Icon, type IconComponentType } from '@/components/ui/icon'
import { useAccountSetup } from '@/hooks/useAccountSetup'
import { useAiAccess } from '@/hooks/useAiAccess'
import { PHONE_QUERY, useMediaQuery } from '@/hooks/useMediaQuery'
import { usePermissions } from '@/hooks/usePermissions'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { cn } from '@/lib/utils'
import type {
  SetupProgress,
  SetupStep,
  SetupSteps,
} from '@/types/account-setup'
import { SetupBar, StepDot, StepResult } from './StepParts'
import { SETUP_STEPS, stepInfo, welcomePath } from './steps'

export function SetupCard() {
  const { setup, save } = useAccountSetup()

  if (!setup?.open || !setup.steps) return null
  return setup.next ? (
    <NextStep setup={setup} steps={setup.steps} next={setup.next} />
  ) : (
    <AllDone setup={setup} steps={setup.steps} onClosed={save} />
  )
}

/** A moldura dos dois cartões. */
function Card({
  className,
  children,
}: {
  className: string
  children: ReactNode
}) {
  return (
    <section
      aria-label="Configuração da conta"
      className={cn(
        'rounded-lg border border-gray-200 bg-white p-4 shadow-xs lg:px-6 lg:py-5',
        className,
      )}
    >
      {children}
    </section>
  )
}

function NextStep({
  setup,
  steps,
  next,
}: {
  setup: SetupProgress
  steps: SetupSteps
  next: SetupStep
}) {
  const phone = useMediaQuery(PHONE_QUERY)
  const { access } = useAiAccess()
  // No celular, os seis passos só a pedido
  const [open, setOpen] = useState(false)

  const { step, label, plain, path, ...info } = stepInfo(next)
  const description =
    (!access.enabled && plain?.description) ||
    (phone && info.subtitle) ||
    info.description

  const start = (
    <Button
      asChild
      LeftIcon={access.enabled ? IconRobot : undefined}
      className="max-lg:h-11 max-lg:w-full"
    >
      <Link href={welcomePath(step)}>
        {access.enabled ? 'Fazer com o assistente' : 'Fazer agora'}
      </Link>
    </Button>
  )
  const title = (
    <h2 className="text-base font-semibold text-gray-800 lg:text-lg">
      {setup.done ? 'Continue de onde parou' : 'Vamos preparar a sua conta'}
    </h2>
  )

  if (phone) {
    return (
      <Card className="flex flex-col gap-3.5">
        <div className="flex items-baseline justify-between gap-3">
          {title}
          <span className="shrink-0 text-sm text-gray-600">
            {setup.done} de {setup.total}
          </span>
        </div>
        <SetupBar done={setup.done} total={setup.total} size="lg" />
        <div className="flex items-start gap-3">
          <StepDot
            number={SETUP_STEPS.findIndex((item) => item.step === step) + 1}
            done={false}
            current
          />
          <p className="flex min-w-0 flex-col text-sm">
            <span className="font-semibold text-gray-800">
              Próximo passo: {label}
            </span>
            <span className="text-gray-600">{description}</span>
          </p>
        </div>
        {start}
        <Button
          type="button"
          variant="neutralGhost"
          className="-mb-2 -mt-1.5 h-11 w-full"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? 'Esconder os passos' : 'Ver os seis passos'}
          <Icon icon={open ? IconChevronUp : IconChevronDown} />
        </Button>
        {open && <StepsList steps={steps} next={next} />}
      </Card>
    )
  }

  return (
    <Card className="flex flex-wrap gap-x-8 gap-y-6">
      <div className="flex flex-[1_1_320px] flex-col gap-3.5 min-[1130px]:max-w-[440px]">
        <div className="flex items-baseline justify-between gap-3">
          {title}
          <span className="shrink-0 text-sm text-gray-600">
            {setup.done} de {setup.total} prontos
          </span>
        </div>
        <SetupBar done={setup.done} total={setup.total} size="lg" />
        <div className="flex flex-col gap-3 rounded-lg bg-brand-50 px-4 py-3.5">
          <p className="flex flex-col gap-0.5 text-sm">
            <span className="font-semibold text-gray-800">
              Próximo passo: {label}
            </span>
            <span className="text-gray-700">{description}</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {start}
            <Button asChild variant="neutralGhost">
              <Link href={path}>Fazer pela tela</Link>
            </Button>
          </div>
        </div>
      </div>
      <StepsList
        steps={steps}
        next={next}
        // Na tela estreita a lista cai para a linha de baixo
        className="flex-[1_1_380px] grid-flow-col grid-cols-2 grid-rows-3 gap-x-6 border-gray-200 min-[1130px]:border-l min-[1130px]:pl-8"
      />
    </Card>
  )
}

/** Os seis passos: o que ficou pronto em cada um, e qual é o próximo. */
function StepsList({
  steps,
  next,
  className,
}: {
  steps: SetupSteps
  next: SetupStep
  className?: string
}) {
  return (
    <ol className={cn('grid gap-y-1', className)}>
      {SETUP_STEPS.map(({ step, title }, index) => {
        const { done } = steps[step]
        const current = step === next
        return (
          <li
            key={step}
            aria-current={current ? 'step' : undefined}
            className="flex min-h-12 items-center gap-3"
          >
            <StepDot number={index + 1} done={done} current={current} />
            <span className="flex min-w-0 flex-col">
              <span
                className={cn(
                  'text-sm',
                  current ? 'font-semibold' : 'font-medium',
                  done || current ? 'text-gray-800' : 'text-gray-600',
                )}
              >
                {title}
              </span>
              {done ? (
                <span className="truncate text-xs text-gray-600">
                  <StepResult step={step} steps={steps} />
                </span>
              ) : (
                current && (
                  <span className="text-xs text-brand-700">Próximo passo</span>
                )
              )}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

const FURTHER: {
  icon: IconComponentType
  title: string
  text: string
  href: string
  permission: string
  feature?: string
}[] = [
  {
    icon: IconUsers,
    title: 'Convidar a equipe',
    text: 'Cada pessoa com o seu acesso',
    href: '/configuracoes/empresa-e-sistema/colaboradores-e-usuarios',
    permission: 'company_settings:users:view',
  },
  {
    icon: IconTableImport,
    title: 'Trazer os clientes',
    text: 'De uma planilha que você já tem',
    href: '/configuracoes/importacoes',
    permission: 'import_settings:clients:view',
  },
  {
    icon: IconFileInvoice,
    title: 'Configurar a nota fiscal',
    text: 'Certificado e dados fiscais',
    href: '/configuracoes/nota-fiscal',
    permission: 'nota_fiscal:config:view',
    feature: 'nota_fiscal',
  },
]

function AllDone({
  setup,
  steps,
  onClosed,
}: {
  setup: SetupProgress
  steps: SetupSteps
  onClosed: (progress: SetupProgress) => void
}) {
  const { hasPermission } = usePermissions()
  const { hasFeature } = usePlanFeatures()
  const [closing, setClosing] = useState(false)

  const further = FURTHER.filter(
    ({ permission, feature }) =>
      hasPermission(permission) && (!feature || hasFeature(feature)),
  )

  const close = async () => {
    setClosing(true)
    const res = await closeAccountSetup()
    setClosing(false)
    if (res.success) onClosed(res.data)
    else toast.error(res.message)
  }

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2">
        <FeaturedIcon Icon={IconCheck} tone="success" />
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-gray-800 lg:text-lg">
            Tudo pronto. A partir de agora é de verdade
          </h2>
          <p className="text-sm text-gray-600">
            {steps.quotation.quotation ? (
              <>Os novos orçamentos saem na série {steps.live.series}.</>
            ) : (
              <>
                O orçamento de treino foi apagado, e os novos saem na série{' '}
                {steps.live.series}.
              </>
            )}
          </p>
        </div>
        <Button
          type="button"
          variant="neutralOutline"
          className="max-lg:h-11 max-lg:w-full"
          isLoading={closing}
          onClick={close}
        >
          Fechar
        </Button>
      </div>
      <SetupBar done={setup.done} total={setup.total} size="lg" />
      {further.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-gray-700">
            Quando quiser, eu ajudo também com
          </h3>
          <ul className="grid gap-3 lg:grid-cols-3">
            {further.map(({ icon, title, text, href }) => (
              <li key={href} className="flex">
                <Link
                  href={href}
                  className="flex min-w-0 flex-1 items-center gap-3 rounded-lg border border-gray-200 px-4 py-3.5 transition-colors duration-fast hover:border-gray-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-1"
                >
                  <Icon icon={icon} size="lg" className="text-brand-600" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-sm font-semibold text-gray-800">
                      {title}
                    </span>
                    <span className="text-xs text-gray-600">{text}</span>
                  </span>
                  <Icon
                    icon={IconChevronRight}
                    size="sm"
                    className="text-gray-500"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  )
}
