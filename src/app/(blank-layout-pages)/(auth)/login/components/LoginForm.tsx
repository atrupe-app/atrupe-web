'use client'

// React
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'

// UI
import { Form } from '@/components/ui/form'
import { Button } from '@/components/ui/button'

// Components
import { FormInput } from '@/components/common/form/FormInput'
import { FormCheckbox } from '@/components/common/form/FormCheckbox'
import {
  Turnstile,
  chaveDeAutomacao,
  navegadorAutomatizado,
  turnstileEnabled,
} from '@/components/seguranca/Turnstile'

// Third
import { signIn } from 'next-auth/react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

// Types
import { type LoginType, loginSchema } from './schema'
import { safeRedirectPath } from '@/lib/safeRedirect'
import { betaEntryUrl, takeTicket } from '@/lib/ingresso-do-beta'
import {
  type Channel,
  CHANNEL_BUTTON,
  CHANNEL_MESSAGE,
  IS_BETA_APP,
  channelFromParam,
  channelUrl,
} from '@/config/channels'

// Icons
import { IconArrowRight } from '@tabler/icons-react'

export function LoginForm() {
  const [errorState, setErrorState] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  // O token do Turnstile vale um envio; a `key` nova gera outro.
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null)
  const [turnstileKey, setTurnstileKey] = useState(0)
  // A chave de acesso para automação (nossos testes e o Super Admin por
  // programa) libera o botão sem a verificação; o servidor é quem a confere.
  const [automationKey, setAutomationKey] = useState('')
  useEffect(() => setAutomationKey(chaveDeAutomacao()), [])

  const router = useRouter()

  const searchParams = useSearchParams()

  // A empresa está na outra versão do Atrupe: vem do login recusado ou da
  // sessão encerrada por isso (/logout?versao=…).
  const [channel, setChannel] = useState<Channel | null>(() =>
    channelFromParam(searchParams.get('versao')),
  )
  // O ingresso do login recusado: o botão entra no beta já logado.
  const [ticket, setTicket] = useState<string | null>(null)
  // Quem está no beta só tem um caminho: o botão "Entrar no beta". O "Entrar"
  // e a verificação contra robôs saem da tela.
  const goesToBeta = channel === 'beta' && !IS_BETA_APP

  // Só destinos internos: um ?to=https://… levaria a pessoa para fora logo
  // depois de ela digitar a senha.
  const redirectUrl = safeRedirectPath(searchParams.get('to'))

  useEffect(() => {
    if (redirectUrl !== '/') router.refresh()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const form = useForm<LoginType>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: '',
      password: '',
    },
  })

  const {
    handleSubmit,
    watch,
    formState: { isSubmitting },
  } = form

  // Outro e-mail ou outra senha: pode ser outra conta, e o "Entrar" volta
  useEffect(() => {
    const { unsubscribe } = watch((_, { name, type }) => {
      if (type !== 'change' || name === 'remember') return
      setChannel(null)
      setTicket(null)
    })
    return unsubscribe
  }, [watch])

  const goToChannel = (to: Channel) =>
    window.location.assign(
      to === 'beta' ? betaEntryUrl(ticket ?? takeTicket()) : channelUrl(to),
    )

  const onSubmit = async (formValues: LoginType) => {
    // O Enter, com o botão "Entrar" fora da tela
    if (goesToBeta) return
    setErrorState(null)
    setChannel(null)
    setTicket(null)

    const res = await signIn('credentials', {
      username: formValues.username,
      password: formValues.password,
      remember: formValues.remember ? 'true' : 'false',
      turnstileToken: turnstileToken ?? '',
      automationKey: chaveDeAutomacao(),
      automation: navegadorAutomatizado() ? '1' : '',
      redirect: false,
    })

    if (res?.code === 'account_under_review') {
      window.location.assign('/conta-em-analise')
      return
    }

    if (!res?.ok || res.error) {
      setTurnstileToken(null)
      setTurnstileKey((k) => k + 1)
    }

    // "wrong_channel_beta" ou, com o ingresso, "wrong_channel_beta.<ingresso>"
    const [, to, entryTicket] =
      res?.code?.match(/^wrong_channel_([a-z]+)(?:\.(.+))?$/) ?? []
    const wrongChannel = channelFromParam(to)
    if (wrongChannel) {
      setChannel(wrongChannel)
      setTicket(entryTicket ?? null)
      return
    }

    if (res?.error) {
      setErrorState(
        res.code === 'access_transferred'
          ? 'O ambiente desta conta foi transferido para outra empresa, e ela não tem mais acesso a ele. Seu histórico continua lá, no seu nome.'
          : res.code === 'turnstile_failed'
            ? 'Não conseguimos confirmar que é você quem está entrando. Aguarde a verificação abaixo e tente de novo.'
            : 'Dados de acesso inválidos',
      )
      return
    }

    if (res && res.ok && !res.error) {
      setIsLoading(true)
      // Se não há URL de redirecionamento específica, verificar preferência da academy
      if (!redirectUrl) {
        // Aguardar um momento para a sessão ser estabelecida
        await new Promise((resolve) => setTimeout(resolve, 100))

        // Buscar a sessão para obter o userId
        const { getSession } = await import('next-auth/react')
        const session = await getSession()

        if (session?.user?.userId) {
          const academyPrefs = JSON.parse(
            localStorage.getItem('academyPreferences') || '{}',
          )
          const isAcademyEnabled = academyPrefs[session.user.userId] === true

          router.replace(isAcademyEnabled ? '/academy/start' : '/')
        } else {
          router.replace('/')
        }
      } else {
        router.replace(redirectUrl)
      }

      setTimeout(() => {
        setIsLoading(false)
      }, 10000)
    } else {
      setErrorState(
        'Ocorreu um erro. Tente novamente mais tarde ou contate o suporte.',
      )
    }
  }

  return (
    <Form {...form}>
      <form
        onSubmit={handleSubmit(onSubmit)}
        method="post"
        className="flex flex-col gap-5 w-full"
        noValidate
      >
        <FormInput
          name="username"
          type="email"
          label="E-mail"
          placeholder="Digite aqui"
          width="w-full"
        />
        <FormInput
          name="password"
          type="password"
          label="Senha"
          width="w-full"
          placeholder="Digite"
        />
        {errorState && (
          <span className="text-sm font-medium text-error text-center">
            {errorState}
          </span>
        )}
        {channel && (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-gray-200 bg-gray-50 p-4 text-center">
            <span className="text-sm font-medium text-gray-700">
              {CHANNEL_MESSAGE[channel]}
            </span>
            <Button
              type="button"
              variant="default"
              className="w-full"
              onClick={() => goToChannel(channel)}
            >
              {CHANNEL_BUTTON[channel]}
            </Button>
          </div>
        )}
        <div className="flex justify-between items-center w-full">
          <FormCheckbox name="remember" label="Continuar conectado" />
          <Link
            href="/esqueci-minha-senha"
            className="text-sm font-semibold text-success hover:underline"
          >
            Esqueci minha senha
          </Link>
        </div>
        {!goesToBeta && (
          <>
            <Turnstile
              key={turnstileKey}
              action="login"
              onToken={setTurnstileToken}
            />
            <Button
              type="submit"
              variant="default"
              className="mt-2 w-full [&>svg]:ml-0"
              RightIcon={IconArrowRight}
              isLoading={isLoading || isSubmitting}
              disabled={turnstileEnabled() && !turnstileToken && !automationKey}
            >
              Entrar
            </Button>
          </>
        )}
      </form>
      <div className="flex justify-center items-center mt-6 w-full gap-1">
        <span className="text-sm font-medium text-[#344054]">
          Não tem uma conta?
        </span>
        {/* Um <a>, e não o Link: o middleware leva o cadastro ao beta, outro
            site, e o Link tentaria abri-lo por dentro desta página */}
        <a
          href={
            redirectUrl
              ? `/cadastro/inicio?to=${encodeURIComponent(redirectUrl)}`
              : '/cadastro/inicio'
          }
          className="text-sm font-semibold text-success hover:underline"
        >
          Experimente grátis!
        </a>
      </div>
    </Form>
  )
}
