'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { changeTrial } from '@/actions/checkout'
import { useRefreshCompanySession } from '@/hooks/useRefreshCompanySession'
import { cn } from '@/lib/utils'
import type { TrialChangeRequest, TrialView } from '@/types/checkout'

import { UsersAddonCard } from './PlanOffer'

type TrialPlanType = TrialView['planType']

/**
 * Duas etapas lado a lado, no desenho do seletor de ciclo: no teste, qual
 * plano experimentar; na contratação, qual contratar.
 */
export function PlanTypeSwitch({
  value,
  onChange,
  options,
  label,
  disabled,
}: {
  value: TrialPlanType
  onChange: (planType: TrialPlanType) => void
  options: { planType: TrialPlanType; name: string }[]
  label: string
  disabled?: boolean
}) {
  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.planType === value),
  )
  return (
    <div
      className="relative inline-flex rounded-[10px] bg-gray-100 p-0.5"
      role="radiogroup"
      aria-label={label}
    >
      <span
        aria-hidden="true"
        className={cn(
          'absolute left-0.5 top-0.5 z-0 h-[calc(100%-4px)] w-[calc(50%-2px)] rounded-lg bg-white shadow-[0_3px_8px_rgba(16,24,40,.12),0_1px_2px_rgba(16,24,40,.06)] transition-transform duration-slow motion-reduce:transition-none',
          selectedIndex === 1 && 'translate-x-full',
        )}
      />
      {options.map((option) => (
        <label
          key={option.planType}
          className={cn(
            'relative z-[1] flex min-w-[104px] items-center justify-center rounded-lg px-4 py-[7px] text-sm transition-colors',
            value === option.planType
              ? 'font-semibold text-gray-900'
              : 'font-medium text-gray-600',
            disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
          )}
        >
          <input
            type="radio"
            name={label}
            value={option.planType}
            checked={value === option.planType}
            disabled={disabled}
            onChange={() => onChange(option.planType)}
            className="pointer-events-none absolute size-px opacity-0"
          />
          <span>{option.name}</span>
        </label>
      ))}
    </div>
  )
}

/**
 * O teste gratuito (Maicol, 11/12/2026): nos dias grátis, a empresa
 * experimenta o LITE e inclui usuários, sem cobrança. Ao fim do teste, a
 * contratação parte do plano e dos usuários escolhidos aqui.
 */
export function TrialPanel({
  trial,
  planNames,
}: {
  trial: TrialView
  planNames: Record<TrialPlanType, string>
}) {
  const { data: session } = useSession()
  const queryClient = useQueryClient()
  const { apply } = useRefreshCompanySession()
  const [saving, setSaving] = useState(false)
  // Alterar o plano é do administrador principal da conta (Usuário nº 1).
  const canChange = !!session?.company?.isOwner

  const save = async (input: TrialChangeRequest, done: string) => {
    setSaving(true)
    try {
      const res = await changeTrial(input)
      if (!res.success || !res.data) {
        toast.error(res.message ?? 'Não foi possível alterar o teste agora.')
        return
      }
      queryClient.setQueryData(['trial'], res.data.trial)
      await apply(res.data.session)
      toast.success(done)
    } finally {
      setSaving(false)
    }
  }

  const endsAt = new Date(trial.endsAt).toLocaleDateString('pt-BR')
  const allowed =
    trial.includedUsers != null
      ? trial.includedUsers + trial.additionalUsers
      : null

  return (
    <section className="mb-8 flex flex-col gap-4 rounded-xl border border-brand-200 bg-brand-25 p-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold text-gray-900">
          Seu teste gratuito vai até {endsAt}
        </h2>
        <p className="text-sm text-gray-600">
          Experimente o plano e os usuários de que a empresa precisa, sem
          cobrança. Ao contratar, o plano e os usuários escolhidos aqui já vêm
          marcados.
          {!canChange &&
            ' Só o administrador principal da conta pode alterar o teste.'}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-medium text-gray-700">
          Plano no teste
        </span>
        <PlanTypeSwitch
          label="Plano no teste"
          value={trial.planType}
          disabled={!canChange || saving}
          options={[
            { planType: 'START', name: planNames.START },
            { planType: 'LITE', name: planNames.LITE },
          ]}
          onChange={(planType) =>
            save({ planType }, `O teste passou para o ${planNames[planType]}.`)
          }
        />
      </div>

      <UsersAddonCard
        value={trial.additionalUsers}
        max={trial.maxAdditionalUsers}
        disabled={!canChange || saving}
        priceCents={null}
        hint={
          allowed != null
            ? `No teste: ${allowed} ${allowed === 1 ? 'usuário' : 'usuários'} no total, ${trial.usersInUse} em uso. Sem cobrança até contratar.`
            : 'Sem cobrança até contratar.'
        }
        onChange={(additionalUsers) =>
          save(
            { additionalUsers },
            additionalUsers > trial.additionalUsers
              ? 'Usuário incluído no teste.'
              : 'Usuário retirado do teste.',
          )
        }
      />
    </section>
  )
}
