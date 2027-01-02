'use client'

// As peças do progresso da configuração inicial: a barra de seis partes, a
// bolinha de cada passo e o que já ficou pronto nele.

import { IconCheck } from '@tabler/icons-react'

import { useMoney } from '@/hooks/useMoney'
import { cn } from '@/lib/utils'
import type { SetupStep, SetupSteps } from '@/types/account-setup'

export function SetupBar({
  done,
  total,
  size = 'md',
  className,
}: {
  done: number
  total: number
  size?: 'md' | 'lg'
  className?: string
}) {
  return (
    <div
      role="img"
      aria-label={`${done} de ${total} passos prontos`}
      className={cn('flex gap-1', className)}
    >
      {Array.from({ length: total }, (_, index) => (
        <span
          key={index}
          className={cn(
            'flex-1 rounded-full',
            size === 'lg' ? 'h-2' : 'h-1.5',
            index < done ? 'bg-success-600' : 'bg-gray-200',
          )}
        />
      ))}
    </div>
  )
}

export function StepDot({
  number,
  done,
  current,
}: {
  number: number
  done: boolean
  current: boolean
}) {
  if (done) {
    return (
      <span
        aria-hidden="true"
        className="flex size-6 shrink-0 items-center justify-center rounded-full border border-success-200 bg-success-50 text-success-700"
      >
        {/* eslint-disable-next-line no-restricted-syntax -- marca de controle dentro do círculo de 24 px, menor que a escala */}
        <IconCheck size={14} stroke={2.5} />
      </span>
    )
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold',
        current
          ? 'border-brand-500 bg-brand-500 text-white'
          : 'border-gray-300 bg-white text-gray-600',
      )}
    >
      {number}
    </span>
  )
}

/** O que ficou pronto num passo, com os números da conta. */
export function StepResult({
  step,
  steps,
}: {
  step: SetupStep
  steps: SetupSteps
}) {
  const money = useMoney()

  if (step === 'business') {
    const { sectors, products } = steps.business
    if (!sectors) return <>{`${products} produtos no cadastro`}</>
    if (products === 1) return <>1 setor e 1 produto</>
    return (
      <>
        {sectors === 1
          ? `1 setor e ${products} produtos`
          : `${sectors} setores e ${products} produtos`}
      </>
    )
  }
  if (step === 'prices') {
    const { priced } = steps.prices
    return (
      <>
        {priced === 1
          ? '1 produto com o seu preço'
          : `${priced} produtos com o seu preço`}
      </>
    )
  }
  if (step === 'company') {
    return (
      <>
        {steps.company.withoutCnpj
          ? 'Por enquanto, sem CNPJ'
          : steps.company.name}
      </>
    )
  }
  if (step === 'logo') return <>Já sai em cada proposta</>
  if (step === 'quotation') {
    const { quotation } = steps.quotation
    if (!quotation) return <>Feito no treino</>
    return (
      <>
        {quotation.training
          ? `${money(quotation.value)}, na série de treino`
          : money(quotation.value)}
      </>
    )
  }
  return <>Os orçamentos já são de verdade</>
}
