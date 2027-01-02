'use client'

// As peças da conversa de boas-vindas (31/12/2026): as falas, o cartão que a
// pessoa confere antes de aplicar, os jeitos de responder e o campo de baixo.

import {
  useEffect,
  useRef,
  type FormEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import {
  IconCheck,
  IconCircleCheck,
  IconSend,
  IconSparkles,
} from '@tabler/icons-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Icon, type IconComponentType } from '@/components/ui/icon'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { useWelcome } from './welcome-context'

/** Uma fala do assistente. */
export function Say({ children }: { children: ReactNode }) {
  return (
    <div className="max-w-[78%] self-start rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm leading-6 text-gray-800 shadow-xs max-lg:max-w-[92%]">
      {children}
    </div>
  )
}

/** A pergunta: uma fala do assistente ou, no celular, o título da tela. */
export function Question({ title, text }: { title: string; text?: string }) {
  const { phone } = useWelcome()
  const heading = useRef<HTMLHeadingElement>(null)

  // A pergunta muda sem trocar de página: o foco leva o leitor de tela a ela
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [])

  if (phone) {
    return (
      <div className="space-y-1">
        <h1
          ref={heading}
          tabIndex={-1}
          className="text-xl font-semibold text-gray-800 outline-none"
        >
          {title}
        </h1>
        {text && <p className="text-pretty text-sm text-gray-600">{text}</p>}
      </div>
    )
  }
  return (
    <Say>
      <h2
        ref={heading}
        tabIndex={-1}
        className="inline font-semibold outline-none"
      >
        {title}
      </h2>{' '}
      {text}
    </Say>
  )
}

/** O que a pessoa respondeu. */
export function Answer({
  icon,
  children,
}: {
  icon?: IconComponentType
  children: ReactNode
}) {
  return (
    <div className="flex max-w-[78%] items-start gap-2.5 self-end rounded-lg bg-brand-600 px-4 py-3 text-sm leading-6 text-white shadow-xs max-lg:max-w-[92%]">
      {icon && <Icon icon={icon} size="sm" className="mt-1" />}
      <span className="min-w-0 whitespace-pre-wrap break-words">
        {children}
      </span>
    </div>
  )
}

/** O que o passo anterior gravou. */
export function DoneLine({ children }: { children: ReactNode }) {
  return (
    <div
      role="status"
      className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2.5"
    >
      <Icon icon={IconCircleCheck} className="text-success-700" />
      <p className="min-w-0 flex-1 text-sm text-gray-800">{children}</p>
      <Badge variant="successLight">Aplicada</Badge>
    </div>
  )
}

/** Uma caixa branca da conversa. */
export function Panel({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return (
    <div
      className={cn('rounded-lg border border-gray-200 bg-white', className)}
    >
      {children}
    </div>
  )
}

/**
 * O cartão que a pessoa confere: a mesma moldura da proposta do assistente.
 * Nada é gravado antes do botão principal.
 */
export function ReviewCard({
  title,
  confirmLabel,
  onConfirm,
  confirming,
  disabled,
  cancelLabel,
  onCancel,
  reversible,
  quiet,
  children,
}: {
  title: string
  confirmLabel: string
  onConfirm: () => void
  confirming: boolean
  disabled?: boolean
  cancelLabel: string
  onCancel: () => void
  // "Nada muda", no lugar de "nada é gravado"
  reversible?: boolean
  // Já estava na tela com a pergunta, que fica com o foco
  quiet?: boolean
  children: ReactNode
}) {
  const heading = useRef<HTMLHeadingElement>(null)

  // O cartão aparece no lugar do que a pessoa clicou: o foco vai a ele
  useEffect(() => {
    if (!quiet) heading.current?.focus({ preventScroll: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <section
      aria-label={title}
      className="space-y-3 rounded-lg border border-brand-200 bg-brand-25 p-3"
    >
      <div className="flex items-center gap-2 text-brand-700">
        <Icon icon={IconSparkles} size="sm" />
        <h3
          ref={heading}
          tabIndex={-1}
          className="min-w-0 flex-1 text-sm font-medium outline-none"
        >
          {title}
        </h3>
        <Badge variant="warningLight">Proposta</Badge>
      </div>
      {children}
      <div className="flex flex-wrap items-center gap-2 max-lg:flex-col max-lg:items-stretch">
        <Button
          type="button"
          LeftIcon={IconCheck}
          className="max-lg:h-11"
          isLoading={confirming}
          disabled={disabled}
          onClick={onConfirm}
        >
          {confirmLabel}
        </Button>
        <Button
          type="button"
          variant="neutralOutline"
          className="max-lg:h-11"
          disabled={confirming}
          onClick={onCancel}
        >
          {cancelLabel}
        </Button>
        <span className="text-xs text-gray-600 lg:pl-1">
          {reversible
            ? 'Nada muda até você confirmar.'
            : 'Nada é gravado até você aplicar.'}
        </span>
      </div>
    </section>
  )
}

/** Um dos jeitos de responder. */
export function WayButton({
  icon,
  title,
  text,
  active,
  disabled,
  onClick,
}: {
  icon: IconComponentType
  title: string
  // Só na tela larga: no celular fica o nome
  text: string
  active?: boolean
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex flex-col items-start gap-2.5 rounded-lg border p-3.5 text-left transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-1 disabled:opacity-60 max-lg:min-h-[68px] max-lg:flex-1 max-lg:items-center max-lg:justify-center max-lg:gap-1.5 max-lg:p-2 max-lg:text-center',
        active
          ? 'border-brand-500 bg-brand-50'
          : 'border-gray-200 bg-white hover:border-gray-400',
      )}
    >
      <Icon
        icon={icon}
        size="lg"
        className={active ? 'text-brand-600' : 'text-gray-700'}
      />
      <span className="flex flex-col gap-0.5">
        <span className="text-sm font-semibold text-gray-800">{title}</span>
        <span
          className={cn(
            'text-xs max-lg:hidden',
            active ? 'text-brand-700' : 'text-gray-600',
          )}
        >
          {text}
        </span>
      </span>
    </button>
  )
}

/** O campo de baixo: escrever e enviar, com os botões de áudio e foto. */
export function Composer({
  value,
  onChange,
  onSend,
  placeholder,
  busy,
  disabled,
  maxLength,
  fieldRef,
  children,
}: {
  value: string
  onChange: (value: string) => void
  onSend: (text: string) => void
  placeholder: string
  busy?: boolean
  disabled?: boolean
  maxLength?: number
  fieldRef?: RefObject<HTMLTextAreaElement>
  children?: ReactNode
}) {
  const text = value.trim()

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (text && !busy && !disabled) onSend(text)
  }

  return (
    <form onSubmit={submit} className="flex items-end gap-2">
      <label className="min-w-0 flex-1">
        <span className="sr-only">Sua resposta</span>
        <Textarea
          ref={fieldRef}
          rows={2}
          value={value}
          maxLength={maxLength}
          disabled={disabled}
          placeholder={placeholder}
          className="max-h-32 min-h-[52px] resize-none"
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault()
              event.currentTarget.form?.requestSubmit()
            }
          }}
        />
      </label>
      {children}
      <Button
        type="submit"
        size="iconMd"
        isLoading={busy}
        disabled={!text || disabled}
        aria-label="Enviar"
        title="Enviar"
      >
        <Icon icon={IconSend} />
      </Button>
    </form>
  )
}

/** O que a pergunta não conseguiu buscar, com a saída. */
export function StepError({
  message,
  onRetry,
}: {
  message: string
  onRetry: () => void
}) {
  return (
    <Panel className="flex flex-wrap items-center gap-3 px-4 py-3">
      <p className="min-w-0 flex-1 text-sm text-gray-700">{message}</p>
      <Button type="button" variant="neutralOutline" onClick={onRetry}>
        Tentar de novo
      </Button>
    </Panel>
  )
}
