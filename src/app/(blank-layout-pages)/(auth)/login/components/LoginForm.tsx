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
  type TurnstileStatus,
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
import { cn } from '@/lib/utils'
import { safeRedirectPath } from '@/lib/safeRedirect'
import { linkDoSuporte } from '@/lib/suporte-whatsapp'
import { SsoButtons } from '@/components/auth/SsoButtons'
import type { ProvedoresAtivos } from '@/lib/provedores-de-entrada'
import { AUTH_BUTTON, AUTH_FIELD } from '@/components/auth/estilos'
import {
  type Channel,
  CHANNEL_BUTTON,
  CHANNEL_MESSAGE,
  IS_BETA_APP,
  channelFromParam,
  channelUrl,
} from '@/config/channels'

// Icons
import { IconArrowRight, IconLock, IconMail } from '@tabler/icons-react'
import { ICON_SIZE } from '@/lib/icon-sizes'

const BLOCKED_MESSAGE =
  'Acesso bloqueado por atividade suspeita. Fale com o suporte do Atrupe para explicar o que aconteceu.'

/**
 * O motivo de a entrada pelo Google ou pela Microsoft não ter aberto a sessão
 * (17/12/2026), vindo no endereço (`?provedor=`). O formulário de e-mail e
 * senha segue disponível logo abaixo.
 */
const PROVIDER_MESSAGE: Record<string, string> = {
  colaborador:
    'Entre com o e-mail e a senha que o administrador da sua empresa cadastrou.',
  'email-nao-verificado':
    'Não foi possível confirmar o seu e-mail com o provedor. Cadastre-se com e-mail e senha.',
  transferido:
    'O ambiente desta conta foi transferido para outra empresa, e ela não tem mais acesso a ele. Seu histórico continua lá, no seu nome.',
  recusado:
    'Não foi possível abrir o teste com este e-mail. Fale com o suporte do Atrupe.',
  invalido: 'Dados de acesso inválidos',
  erro: 'Não foi possível entrar agora. Tente de novo ou entre com e-mail e senha.',
}

const noSubscription = () => () => {}

/** Por onde a pessoa chegou ao beta, para a saudação acima do formulário. */
type BetaWelcome = 'aceite' | 'cadastro' | 'provedor'

/**
 * Liga o Academy na entrada do usuário que acabou de entrar, como o fim do
 * cadastro faz no endereço de sempre.
 */
async function rememberAcademyOnLogin() {
  // Aguardar um momento para a sessão ser estabelecida
  await new Promise((resolve) => setTimeout(resolve, 100))
  const { getSession } = await import('next-auth/react')
  // Sem o aviso às abas (lib/cookies-da-sessao.ts), como abaixo
  const session = await getSession({ broadcast: false })
  const userId = session?.user?.userId
  if (!userId) return
  const academyPrefs = JSON.parse(
    localStorage.getItem('academyPreferences') || '{}',
  )
  academyPrefs[userId] = true
  localStorage.setItem('academyPreferences', JSON.stringify(academyPrefs))
}

export function LoginForm({
  provedores,
  emailSemConta = null,
  numeroDoSuporte = null,
}: {
  /** Os provedores (Google, Microsoft) configurados no ambiente. */
  provedores?: ProvedoresAtivos
  /** O e-mail do provedor que ainda não tem conta no Atrupe. */
  emailSemConta?: string | null
  /** O WhatsApp do suporte, para quem não passa da verificação. */
  numeroDoSuporte?: string | null
}) {
  const [errorState, setErrorState] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  // O token do Turnstile vale um envio; a `key` nova gera outro.
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null)
  const [turnstileKey, setTurnstileKey] = useState(0)
  const [verificacao, setVerificacao] = useState<TurnstileStatus>('checking')
  // A chave de acesso para automação (nossos testes e o Super Admin por
  // programa) libera o botão sem a verificação; o servidor é quem a confere.
  const [automationKey, setAutomationKey] = useState('')
  useEffect(() => setAutomationKey(chaveDeAutomacao()), [])
  const aguardandoVerificacao =
    turnstileEnabled() && !turnstileToken && !automationKey
  // O botão diz por que está travado; na falha, quem explica é o Turnstile
  const verificando = aguardandoVerificacao && verificacao === 'checking'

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
  // Veio do endereço de sempre, e o ingresso já tinha vencido
  const ticketExpired = searchParams.get('acesso') === 'expirado'
  // A entrada pelo Google ou pela Microsoft voltou sem sessão
  const provedor = searchParams.get('provedor')
  const [semConta, setSemConta] = useState(
    provedor === 'sem-conta' && !!emailSemConta,
  )
  const [providerMessage, setProviderMessage] = useState<string | null>(
    (provedor && PROVIDER_MESSAGE[provedor]) || null,
  )
  // Chegou de um cadastro terminado no endereço de sempre, que põe a conta
  // nova no beta (09/12/2026): ela entra com a senha que acabou de criar.
  // Desde 11/12/2026 o cadastro é feito aqui, e só chega assim quem já estava
  // no meio dele
  const arrivedFromSignup = IS_BETA_APP && searchParams.get('cadastro') === '1'
  // O mesmo, de quem criou a conta pelo Google ou pela Microsoft (17/12/2026):
  // ela entra pelo mesmo botão, e não com senha
  const arrivedFromProviderSignup =
    IS_BETA_APP && searchParams.get('cadastro') === 'provedor'
  // Chegou do aceite da entrada no beta (caixa de aviso do endereço de
  // sempre): a empresa já está aqui, e a pessoa entra com o mesmo usuário
  const [welcomeToBeta, setWelcomeToBeta] = useState<BetaWelcome | null>(() => {
    if (IS_BETA_APP && searchParams.get('aceite') === '1') return 'aceite'
    if (arrivedFromSignup) return 'cadastro'
    if (arrivedFromProviderSignup) return 'provedor'
    return null
  })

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
    setWelcomeToBeta(null)
    setSemConta(false)
    setProviderMessage(null)

    const res = await signIn('credentials', {
      username: formValues.username,
      password: formValues.password,
      // Marcado, a sessão vale 24 horas no lugar de 4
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

    // Bloqueado por atividade suspeita (SEG-4, 12/12/2026): a tela do
    // bloqueio explica e leva ao suporte
    if (res?.code === 'suspicious_activity') {
      window.location.assign('/acesso-bloqueado')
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
      // A conta acabou de nascer no endereço de sempre, cujo cadastro liga o
      // Academy na entrada. A preferência fica guardada por endereço, e aqui
      // ela ainda não existe
      if (arrivedFromSignup) await rememberAcademyOnLogin()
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
      {semConta && (
        <div className="mb-6 flex flex-col items-center gap-3 rounded-lg border border-brand-200 bg-brand-50 p-4 text-center">
          <span className="text-sm font-medium text-gray-800">
            Não encontramos uma conta com o e-mail {emailSemConta}. Quer criar
            uma conta grátis?
          </span>
          <Button
            type="button"
            variant="default"
            className="w-full"
            onClick={() => window.location.assign('/cadastro/dados-da-empresa')}
          >
            Criar conta
          </Button>
        </div>
      )}
      <SsoButtons
        divider="ou entre com e-mail"
        origem="login"
        provedores={provedores}
        redirectTo={redirectUrl}
        novo={arrivedFromProviderSignup}
      />
      <form
        onSubmit={handleSubmit(onSubmit)}
        method="post"
        className="flex flex-col gap-5 w-full"
        noValidate
      >
        {welcomeToBeta && (
          <div className="rounded-lg border border-brand-200 bg-brand-50 p-4 text-center text-sm font-medium text-gray-800">
            {welcomeToBeta === 'provedor' ? (
              <>
                Sua conta foi criada e já começa no beta do Atrupe. Para entrar,
                clique no mesmo botão que você usou no cadastro: Google ou
                Microsoft.
              </>
            ) : welcomeToBeta === 'cadastro' ? (
              <>
                Sua conta foi criada e já começa no beta do Atrupe. Entre com o
                e-mail e a senha que você acabou de cadastrar.
              </>
            ) : (
              <>
                Sua empresa entrou no beta do Atrupe. Entre com o mesmo usuário
                e senha de sempre.
              </>
            )}
          </div>
        )}
        <FormInput
          name="username"
          type="email"
          label="E-mail"
          placeholder="Digite aqui"
          width="w-full"
          className={AUTH_FIELD}
          startAdornment={<IconMail size={ICON_SIZE.md} aria-hidden />}
        />
        <FormInput
          name="password"
          type="password"
          label="Senha"
          width="w-full"
          placeholder="Digite"
          className={AUTH_FIELD}
          startAdornment={<IconLock size={ICON_SIZE.md} aria-hidden />}
        />
        {!errorState && blockedOnArrival && (
          <span className="text-sm font-medium text-error text-center">
            {BLOCKED_MESSAGE}
          </span>
        )}
        {!errorState && providerMessage && (
          <span className="text-sm font-medium text-error text-center">
            {providerMessage}
          </span>
        )}
        {!errorState && ticketExpired && (
          <span className="text-sm font-medium text-gray-700 text-center">
            O acesso direto ao beta expirou. Entre com seu e-mail e senha.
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
        <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2">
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
          onStatus={setVerificacao}
          suporte={
            numeroDoSuporte &&
            linkDoSuporte(
              numeroDoSuporte,
              'Olá! Não consigo entrar no Atrupe: a verificação de segurança não conclui.',
            )
          }
        />
        <Button
          type="submit"
          variant="default"
          className={cn(AUTH_BUTTON, 'mt-2')}
          RightIcon={verificando ? undefined : IconArrowRight}
          isLoading={isLoading || isSubmitting}
          disabled={aguardandoVerificacao}
        >
          {verificando ? 'Verificando sua conexão…' : 'Entrar'}
        </Button>
      </form>
      <div className="flex justify-center items-center mt-5 w-full gap-1">
        <span className="text-sm text-gray-500">Não tem uma conta?</span>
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
