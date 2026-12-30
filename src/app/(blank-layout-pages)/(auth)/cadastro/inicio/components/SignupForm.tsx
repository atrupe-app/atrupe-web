'use client'

// React
import Link from 'next/link'
import { useState } from 'react'
import { useRouter } from '@/hooks/useRouter'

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
import { type SignupType, signupSchema } from './schema'

// Icons
import { IconArrowNarrowRight, IconBrandWhatsapp } from '@tabler/icons-react'
import { Icon } from '@/components/ui/icon'

// Actions
import { iniciarCadastro } from '@/actions/protecao-cadastro'
import { lerOrigemDoCadastro } from '@/lib/origem-do-cadastro'
import { useAttributionStore } from '@/store/attributionStore'

// Store
import { useSignupStore } from '@/store/signupStore'

import { MaskPhoneNumber } from '@/lib/utils'
import { safeRedirectPath } from '@/lib/safeRedirect'
import { SsoButtons } from '@/components/auth/SsoButtons'
import type { ProvedoresAtivos } from '@/lib/provedores-de-entrada'
import { AUTH_BUTTON, AUTH_FIELD } from '@/components/auth/estilos'
import { linkDoSuporte } from '@/lib/suporte-whatsapp'

export function SignupForm({
  redirectTo,
  termsVersion,
  entersBeta = false,
  numeroDoSuporte,
  provedores,
}: {
  /** Os provedores (Google, Microsoft) configurados no ambiente. */
  provedores?: ProvedoresAtivos
  redirectTo?: string
  /** A versão vigente dos Termos de Uso do teste. */
  termsVersion: number
  /** A conta nova começa no beta (09/12/2026): o aviso fica junto do aceite. */
  entersBeta?: boolean
  numeroDoSuporte: string | null
}) {
  const router = useRouter()
  const {
    signupData,
    setSignupData,
    setCountdown,
    setVerificationToken,
    setRedirectTo,
  } = useSignupStore()

  // O token da verificação contra robôs vale uma vez: a cada envio, outro.
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null)
  const [turnstileKey, setTurnstileKey] = useState(0)
  const [verificacao, setVerificacao] = useState<TurnstileStatus>('checking')
  // E-mail pessoal recusado: o aviso mostra o caminho do suporte.
  const [emailPessoal, setEmailPessoal] = useState(false)

  const form = useForm<SignupType>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      name: signupData?.name || '',
      email: signupData?.email || '',
      company: signupData?.company || '',
      mobile: signupData?.mobile || '',
      terms: false,
    },
    // Valida ao sair do campo e, depois do primeiro erro, a cada tecla: o
    // erro some assim que o valor fica válido.
    mode: 'onTouched',
    reValidateMode: 'onChange',
  })

  const {
    setValue,
    setError,
    handleSubmit,
    formState: { isSubmitting, isValid },
  } = form

  const aguardandoVerificacao = turnstileEnabled() && !turnstileToken
  // Com o formulário pronto, o botão diz que só falta a verificação; na
  // falha, quem explica é o Turnstile
  const verificando =
    isValid && aguardandoVerificacao && verificacao === 'checking'

  const onSubmit = async (data: SignupType) => {
    setEmailPessoal(false)
    // Normalizar email antes de enviar (evita problemas de case no fluxo inteiro)
    const normalizedEmail = data.email.toLowerCase().trim()

    // Enviar email para verificação
    const res = await iniciarCadastro({
      email: normalizedEmail,
      name: data.name,
      companyName: data.company,
      phone: data.mobile,
      turnstileToken: turnstileToken ?? undefined,
      automation: navegadorAutomatizado(),
      // A origem vai já no primeiro passo, para valer também no cadastro
      // que não chega ao fim. Sem cookie nem link marcado, vai "direto".
      origin: lerOrigemDoCadastro(useAttributionStore.getState()),
    })

    // O token foi usado: o próximo envio pede outro.
    setTurnstileToken(null)
    setTurnstileKey((key) => key + 1)

    if (!res.success) {
      // O e-mail pessoal abre o teste desde 12/12/2026; EMAIL_NOT_CORPORATE
      // fica para o servidor antigo, até o novo ser publicado
      if (
        res.code === 'EMAIL_NOT_CORPORATE' ||
        res.code === 'EMAIL_DISPOSABLE' ||
        res.code === 'EMAIL_INVALID'
      ) {
        setError('email', { message: res.message })
        setEmailPessoal(res.code === 'EMAIL_NOT_CORPORATE')
        return
      }
      toast.error(res.message)
      return
    }

    // Armazenar dados do formulário no store (com email normalizado e a
    // versão dos Termos aceita, que vai no fim do cadastro)
    setSignupData({ ...data, email: normalizedEmail, termsVersion })
    // Quem veio de um endereço protegido volta para ele depois do cadastro.
    setRedirectTo(safeRedirectPath(redirectTo))

    // Usar o tempo retornado pela API ou 120 como fallback
    const countdownTime = res.data?.canResendIn || 120
    setCountdown(countdownTime)

    // In dev/homolog, store the token for easy testing
    if (res.data?.devToken) {
      setVerificationToken(res.data.devToken)
    }

    router.replace('/cadastro/verificar-email')
  }

  return (
    <Form {...form}>
      <SsoButtons
        divider="ou cadastre-se com e-mail"
        origem="cadastro"
        provedores={provedores}
        redirectTo={redirectTo}
        ladoALado
      />
      {/* O cartão mais baixo (Maicol, 30/12/2026): menos espaço entre os
          campos, Nome fantasia e Celular na mesma linha e o rodapé junto,
          para o cadastro caber na janela sem rolar */}
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-3.5"
        noValidate
      >
        <FormInput
          name="name"
          label="Nome completo *"
          placeholder="Digite aqui"
          width="w-full"
          className={AUTH_FIELD}
          autoFocus
        />

        <div className="flex flex-col gap-2">
          <FormInput
            name="email"
            type="email"
            label="E-mail *"
            placeholder="nome@suaempresa.com.br"
            width="w-full"
            className={AUTH_FIELD}
          />
          {emailPessoal && numeroDoSuporte ? (
            <a
              href={linkDoSuporte(
                numeroDoSuporte,
                'Olá! Quero testar o Atrupe, mas minha empresa não tem e-mail próprio.',
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"
            >
              <Icon icon={IconBrandWhatsapp} size="sm" />
              Falar com o suporte
            </a>
          ) : null}
        </div>

        <div className="grid grid-cols-1 items-start gap-3.5 min-[420px]:grid-cols-2 min-[420px]:gap-3">
          <FormInput
            name="company"
            label="Nome fantasia *"
            placeholder="Digite aqui"
            width="w-full"
            className={AUTH_FIELD}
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
        </div>

        <p className="-mt-1.5 text-xs text-gray-500">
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
          <p className="-mt-1 rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-xs leading-[1.45] text-gray-700">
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
            isSubmitting || !isValid || aguardandoVerificacao
          }
          className={AUTH_BUTTON}
          RightIcon={verificando ? undefined : IconArrowNarrowRight}
          isLoading={isSubmitting}
        >
          {verificando ? 'Verificando sua conexão…' : 'Avançar'}
        </Button>

        <div className="text-center text-sm font-medium text-gray-700">
          Já possui uma conta?{' '}
          <Link href="/login" className="text-brand hover:underline">
            Entre agora!
          </Link>
        </div>

        <div className="-mt-1.5 text-balance text-center text-xs text-gray-600">
          {/* A política é a do site (Maicol, 29/11/2026). Os Termos de Uso
              do teste são aceitos na caixa acima (09/12/2026); o contrato,
              na contratação */}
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
