'use client'

// React
import Link from 'next/link'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { useSearchParams } from 'next/navigation'
import { useRouter } from '@/hooks/useRouter'

// UI
import { Form } from '@/components/ui/form'
import { Button } from '@/components/ui/button'

// Components
import { FormInput } from '@/components/common/form/FormInput'
import { FormCheckbox } from '@/components/common/form/FormCheckbox'
import {
  Turnstile,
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
import { SsoButtons } from '@/components/auth/SsoButtons'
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

const BLOCKED_MESSAGE =
  'Acesso bloqueado por atividade suspeita. Fale com o administrador da sua conta.'

const noSubscription = () => () => {}

export function LoginForm() {
  const [errorState, setErrorState] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  // O token do Turnstile vale um envio; a `key` nova gera outro.
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null)
  const [turnstileKey, setTurnstileKey] = useState(0)

  const router = useRouter()

  const searchParams = useSearchParams()

  // A empresa está na outra versão do Atrupe: vem do login recusado ou da
  // sessão encerrada por isso (/logout?versao=…).
  const [channel, setChannel] = useState<Channel | null>(() =>
    channelFromParam(searchParams.get('versao')),
  )

  // Só destinos internos: um ?to=https://… levaria a pessoa para fora logo
  // depois de ela digitar a senha.
  const redirectUrl = safeRedirectPath(searchParams.get('to'))
  // A sessão caiu por bloqueio (SEG-4): o motivo aparece já na entrada
  const blockedOnArrival = searchParams.has('bloqueado')
  // Chegou do aceite da entrada no beta (caixa de aviso do endereço de
  // sempre): a empresa já está aqui, e a pessoa entra com o mesmo usuário
  const [welcomeToBeta, setWelcomeToBeta] = useState(
    () => IS_BETA_APP && searchParams.get('aceite') === '1',
  )

  // Na hidratação vale o valor do servidor (false); quando a tela monta numa
  // navegação do cliente, já vem true
  const clientNavigation = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  )
  const [arrivedByClientNavigation] = useState(clientNavigation)

  // Chegando por navegação do cliente (troca de conta, link do cadastro), o
  // layout raiz ainda tem a sessão anterior, e o refresh o renderiza de novo.
  // Com a página carregada do zero, o servidor acabou de renderizar com os
  // cookies atuais: o refresh só recriaria o formulário, e o que já tivesse
  // sido digitado (ou preenchido pelo navegador) sumia quando a resposta chegava.
  useEffect(() => {
    if (arrivedByClientNavigation && redirectUrl !== '/') router.refresh()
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
    formState: { isSubmitting },
  } = form

  const onSubmit = async (formValues: LoginType) => {
    setErrorState(null)
    setChannel(null)
    setWelcomeToBeta(false)

    const res = await signIn('credentials', {
      username: formValues.username,
      password: formValues.password,
      // Marcado, a sessão vale 24 horas no lugar de 4
      remember: formValues.remember ? 'true' : 'false',
      turnstileToken: turnstileToken ?? '',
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

    const wrongChannel = res?.code?.startsWith('wrong_channel_')
      ? channelFromParam(res.code.slice('wrong_channel_'.length))
      : null
    if (wrongChannel) {
      setChannel(wrongChannel)
      return
    }

    if (res?.error) {
      setErrorState(
        res.code === 'access_transferred'
          ? 'O ambiente desta conta foi transferido para outra empresa, e ela não tem mais acesso a ele. Seu histórico continua lá, no seu nome.'
          : res.code === 'suspicious_activity'
            ? BLOCKED_MESSAGE
            : res.code === 'turnstile_failed'
              ? 'Não conseguimos confirmar que é você quem está entrando. Aguarde a verificação abaixo e tente de novo.'
              : 'Dados de acesso inválidos',
      )
      return
    }

    if (res && res.ok && !res.error) {
      setIsLoading(true)
      // A moldura da página (layout raiz) foi desenhada sem sessão: é nela
      // que entra o CSS do tema da empresa (fundo e cor da marca). Navegando
      // por dentro do app ela não se redesenha (nem com router.refresh), e o
      // fundo gravado só aparecia depois de um F5 (03/12/2026). A entrada é
      // uma navegação completa, como a saída (/logout)
      const enter = (target: string) => window.location.assign(target)
      // Se não há URL de redirecionamento específica, verificar preferência da academy
      if (!redirectUrl) {
        // Aguardar um momento para a sessão ser estabelecida
        await new Promise((resolve) => setTimeout(resolve, 100))

        // Buscar a sessão para obter o userId
        const { getSession } = await import('next-auth/react')
        // Sem o aviso às abas: a própria aba também o recebe e busca a sessão
        // de novo, sem esperar, enquanto a página seguinte já grava a dela
        // (lib/cookies-da-sessao.ts)
        const session = await getSession({ broadcast: false })

        if (session?.user?.userId) {
          const academyPrefs = JSON.parse(
            localStorage.getItem('academyPreferences') || '{}',
          )
          const isAcademyEnabled = academyPrefs[session.user.userId] === true

          enter(isAcademyEnabled ? '/academy/start' : '/')
        } else {
          enter('/')
        }
      } else {
        enter(redirectUrl)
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
      <SsoButtons divider="ou entre com e-mail" />
      <form
        onSubmit={handleSubmit(onSubmit)}
        method="post"
        className="flex flex-col gap-5 w-full"
        noValidate
      >
        {welcomeToBeta && (
          <div className="rounded-lg border border-brand-200 bg-brand-50 p-4 text-center text-sm font-medium text-gray-800">
            Sua empresa entrou no beta do Atrupe. Entre com o mesmo usuário e
            senha de sempre.
          </div>
        )}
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
        {!errorState && blockedOnArrival && (
          <span className="text-sm font-medium text-error text-center">
            {BLOCKED_MESSAGE}
          </span>
        )}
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
              onClick={() => window.location.assign(channelUrl(channel))}
            >
              {CHANNEL_BUTTON[channel]}
            </Button>
          </div>
        )}
        <div className="flex justify-between items-center w-full">
          <FormCheckbox name="remember" label="Continuar conectado" />
          <Link
            href="/esqueci-minha-senha"
            className="text-sm font-semibold text-brand-700 hover:underline"
          >
            Esqueci minha senha
          </Link>
        </div>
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
          disabled={turnstileEnabled() && !turnstileToken}
        >
          Entrar
        </Button>
      </form>
      <div className="flex justify-center items-center mt-6 w-full gap-1">
        <span className="text-sm font-medium text-gray-700">
          Não tem uma conta?
        </span>
        <Link
          href={
            redirectUrl
              ? `/cadastro/inicio?to=${encodeURIComponent(redirectUrl)}`
              : '/cadastro/inicio'
          }
          className="text-sm font-semibold text-brand-700 hover:underline"
        >
          Experimente grátis!
        </Link>
      </div>
    </Form>
  )
}
