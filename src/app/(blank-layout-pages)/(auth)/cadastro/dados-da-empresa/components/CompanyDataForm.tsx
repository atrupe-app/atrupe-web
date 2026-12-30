'use client'

// React
import Link from 'next/link'
import { useState } from 'react'
import { signIn } from 'next-auth/react'

// UI
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@/components/ui/form'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'

// Components
import { toast } from 'sonner'
import { FormInput } from '@/components/common/form/FormInput'
import {
  Turnstile,
  type TurnstileStatus,
  navegadorAutomatizado,
  turnstileEnabled,
} from '@/components/seguranca/Turnstile'

// Third-party
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

// Types
import { type CompanyDataType, companyDataSchema } from './schema'

// Icons
import { IconArrowNarrowRight } from '@tabler/icons-react'

// Actions
import { concluirCadastroPeloProvedor } from '@/actions/protecao-cadastro'

// Store
import { lerOrigemDoCadastro } from '@/lib/origem-do-cadastro'
import { useAttributionStore } from '@/store/attributionStore'

// Analytics
import { trackRegistrationCompleted, hashString } from '@/lib/analytics'

import { MaskPhoneNumber } from '@/lib/utils'
import { safeRedirectPath } from '@/lib/safeRedirect'
import { linkDoSuporte } from '@/lib/suporte-whatsapp'
import { AUTH_BUTTON, AUTH_FIELD } from '@/components/auth/estilos'
import { BETA_APP_URL, IS_BETA_APP, channelUrl } from '@/config/channels'
import { COOKIE_DA_ORIGEM } from '@/lib/provedores-de-entrada'

const PROVIDER_LABEL = { GOOGLE: 'Google', MICROSOFT: 'Microsoft' } as const
const PROVIDER_AUTH_ID = {
  GOOGLE: 'google',
  MICROSOFT: 'microsoft-entra-id',
} as const

export function CompanyDataForm({
  name,
  email,
  provider,
  redirectTo,
  termsVersion,
  entersBeta = false,
  numeroDoSuporte = null,
}: {
  /** O nome que veio do provedor: pode ser corrigido. */
  name: string
  /** O e-mail que o provedor confirmou: não muda. */
  email: string
  provider: 'GOOGLE' | 'MICROSOFT'
  redirectTo?: string
  /** A versão vigente dos Termos de Uso do teste. */
  termsVersion: number
  /** A conta nova começa no beta: o aviso fica junto do aceite. */
  entersBeta?: boolean
  /** O WhatsApp do suporte, para quem não passa da verificação. */
  numeroDoSuporte?: string | null
}) {
  // O token da verificação contra robôs vale uma vez: a cada envio, outro.
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null)
  const [turnstileKey, setTurnstileKey] = useState(0)
  const [verificacao, setVerificacao] = useState<TurnstileStatus>('checking')
  // Conta criada: a tela espera a volta do provedor, já com a sessão
  const [entrando, setEntrando] = useState(false)

  const form = useForm<CompanyDataType>({
    resolver: zodResolver(companyDataSchema),
    defaultValues: { name, company: '', mobile: '', terms: false },
    mode: 'onTouched',
    reValidateMode: 'onChange',
  })

  const {
    setValue,
    handleSubmit,
    formState: { isSubmitting, isValid },
  } = form

  const aguardandoVerificacao = turnstileEnabled() && !turnstileToken
  // Com o formulário pronto, o botão diz que só falta a verificação; na
  // falha, quem explica é o Turnstile
  const verificando =
    isValid && aguardandoVerificacao && verificacao === 'checking'

  const onSubmit = async (data: CompanyDataType) => {
    // Atribuição capturada na entrada do funil: vai com a conta e com o
    // evento de conversão, como no cadastro por e-mail
    const { oppref, gclid, utm } = useAttributionStore.getState()
    const hasUtm = Object.keys(utm).length > 0

    const res = await concluirCadastroPeloProvedor({
      name: data.name,
      company: data.company,
      mobile: data.mobile,
      oppref: oppref ?? undefined,
      gclid: gclid ?? undefined,
      utm: hasUtm ? utm : undefined,
      origin: lerOrigemDoCadastro(useAttributionStore.getState()),
      termsAccepted: data.terms === true,
      termsVersion,
      automation: navegadorAutomatizado(),
      turnstileToken: turnstileToken ?? undefined,
    })

    // O token foi usado: o próximo envio pede outro.
    setTurnstileToken(null)
    setTurnstileKey((key) => key + 1)

    if (!res.success) {
      toast.error(res.message)
      // O vale venceu: a pessoa clica de novo no botão do provedor
      if (res.code === 'PROVIDER_SIGNUP_EXPIRED') {
        window.location.assign('/cadastro/inicio')
      }
      return
    }

    setEntrando(true)

    // A conta nasceu bloqueada para análise: sem entrada, direto à tela que
    // leva ao suporte.
    if (res.data?.underReview) {
      window.location.assign('/conta-em-analise')
      return
    }

    // O evento do cadastro, uma vez por conta, com o id que o backend gerou
    const eventId = res.data?.eventId
    trackRegistrationCompleted({
      dedupKey: eventId ?? `signup:${hashString(email)}`,
      eventId,
      attribution: { oppref, gclid, utm },
    })
    useAttributionStore.getState().clear()

    const destination = safeRedirectPath(redirectTo) ?? '/academy/start'

    // A conta começa na outra versão do Atrupe (a beta ou a de sempre): a
    // API daqui recusaria a entrada. A pessoa vai ao outro endereço e clica
    // no mesmo botão do provedor.
    const startsInBeta = res.data?.beta
    if (startsInBeta !== undefined && startsInBeta !== IS_BETA_APP) {
      window.location.assign(
        startsInBeta
          ? `${BETA_APP_URL}/login?cadastro=provedor&to=${encodeURIComponent(destination)}`
          : channelUrl('estavel'),
      )
      return
    }

    // A entrada: uma volta pelo provedor, que já conhece a pessoa e a devolve
    // sem pedir nada. A sessão nasce do comprovante novo, conferido pela API.
    document.cookie = `${COOKIE_DA_ORIGEM}=login; path=/; max-age=600; samesite=lax`
    await signIn(
      PROVIDER_AUTH_ID[provider],
      {
        redirectTo: `/entrada-provedor?novo=1&to=${encodeURIComponent(destination)}`,
      },
      { login_hint: email },
    )
  }

  return (
    <Form {...form}>
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-6"
        noValidate
      >
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm text-gray-700">
          Você está criando a conta com o {PROVIDER_LABEL[provider]}:{' '}
          <span className="font-semibold text-gray-900">{email}</span>
        </div>

        <FormInput
          name="name"
          label="Nome completo *"
          placeholder="Digite aqui"
          width="w-full"
          className={AUTH_FIELD}
        />

        <FormInput
          name="company"
          label="Nome fantasia *"
          placeholder="Digite aqui"
          width="w-full"
          className={AUTH_FIELD}
          autoFocus
        />

        <FormInput
          name="mobile"
          label="Celular *"
          inputMode="tel"
          placeholder="Digite aqui"
          additionalOnChange={(value) => {
            setValue('mobile', MaskPhoneNumber(value) || '')
          }}
          width="w-full"
          className={AUTH_FIELD}
          maxLength={15}
        />

        <p className="text-xs text-gray-500 -mt-2">
          Campos com * são obrigatórios.
        </p>

        <FormField
          control={form.control}
          name="terms"
          render={({ field }) => (
            <FormItem>
              <div className="flex items-start gap-2">
                <FormControl>
                  <Checkbox
                    id="aceite-dos-termos"
                    className="mt-0.5"
                    checked={field.value === true}
                    onCheckedChange={(checked) =>
                      field.onChange(checked === true)
                    }
                  />
                </FormControl>
                <label
                  htmlFor="aceite-dos-termos"
                  className="text-sm text-gray-700 leading-5"
                >
                  Li e aceito os{' '}
                  <Link
                    href="/termos-de-uso"
                    className="text-brand hover:underline"
                    target="_blank"
                  >
                    Termos de Uso do teste gratuito
                  </Link>
                  .
                </label>
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        {entersBeta && (
          <p className="-mt-2 rounded-lg border border-brand-200 bg-brand-50 p-3 text-sm text-gray-700">
            Sua conta começa no beta do Atrupe, onde os novos recursos e
            melhorias chegam antes da publicação para todos. Os Termos de Uso do
            teste explicam como ele funciona.
          </p>
        )}

        <Turnstile
          key={turnstileKey}
          action="cadastro"
          onToken={setTurnstileToken}
          onStatus={setVerificacao}
          suporte={
            numeroDoSuporte &&
            linkDoSuporte(
              numeroDoSuporte,
              'Olá! Não consigo criar minha conta no Atrupe: a verificação de segurança não conclui.',
            )
          }
        />

        <Button
          type="submit"
          disabled={
            isSubmitting ||
            entrando ||
            !isValid ||
            aguardandoVerificacao
          }
          className={AUTH_BUTTON}
          RightIcon={verificando ? undefined : IconArrowNarrowRight}
          isLoading={isSubmitting || entrando}
        >
          {verificando ? 'Verificando sua conexão…' : 'Criar conta'}
        </Button>

        <div className="text-center text-sm font-medium text-gray-700 mb-2">
          Prefere usar outro e-mail?{' '}
          <Link href="/cadastro/inicio" className="text-brand hover:underline">
            Voltar ao cadastro
          </Link>
        </div>

        <div className="text-sm text-gray-700 text-center">
          Veja como tratamos os seus dados na{' '}
          <a
            href="https://www.atrupe.com.br/politica-de-privacidade/"
            className="text-brand hover:underline"
            target="_blank"
            rel="noopener noreferrer"
          >
            Política de Privacidade
          </a>{' '}
          da Atrupe.
        </div>
      </form>
    </Form>
  )
}
