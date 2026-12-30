'use client'

import { useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type TurnstileApi = {
  render: (
    el: HTMLElement,
    options: {
      sitekey: string
      action?: string
      language?: string
      theme?: 'light' | 'dark' | 'auto'
      appearance?: 'always' | 'execute' | 'interaction-only'
      callback: (token: string) => void
      'expired-callback'?: () => void
      'error-callback'?: (code?: string | number) => void
      'before-interactive-callback'?: () => void
      'after-interactive-callback'?: () => void
      'unsupported-callback'?: () => void
    },
  ) => string
  remove: (widgetId: string) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

/** A chave pública da Cloudflare; sem ela, a verificação fica desligada. */
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY

export const turnstileEnabled = () => !!TURNSTILE_SITE_KEY

/**
 * O navegador se declara automatizado (Playwright, Puppeteer, Selenium e os
 * agentes de IA que navegam por eles). Vai junto do cadastro e do login.
 */
export function navegadorAutomatizado(): boolean {
  try {
    return typeof navigator !== 'undefined' && navigator.webdriver === true
  } catch {
    return false
  }
}

/** Onde o programa que entra com a chave de acesso para automação a deixa. */
export const CHAVE_DE_AUTOMACAO_STORAGE = 'atrupe:chave-de-automacao'

/**
 * A chave de acesso para automação que o programa deixou no navegador antes
 * de abrir o login (os nossos testes e o acesso ao Super Admin por programa).
 * Quem confere a chave é o servidor (`lib/chave-de-automacao.server.ts`):
 * aqui ela só libera o botão e vai junto do login.
 */
export function chaveDeAutomacao(): string {
  try {
    return typeof window === 'undefined'
      ? ''
      : (window.localStorage.getItem(CHAVE_DE_AUTOMACAO_STORAGE) ?? '')
  } catch {
    return ''
  }
}

const API_SRC =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

/** Quanto tempo a tela espera em silêncio antes de explicar a demora. */
const DEMORA_MS = 10_000

let apiScript: HTMLScriptElement | null = null
let apiPromise: Promise<void> | null = null
let apiRetries = 0

/** Joga fora um carregamento que falhou ou não terminou, para tentar outro. */
function descartarApi() {
  apiScript?.remove()
  apiScript = null
  apiPromise = null
  apiRetries += 1
}

/**
 * O script da Cloudflare, uma vez por página. O `next/script` guarda a falha e
 * não carrega de novo o mesmo endereço, e o "Tentar de novo" precisa disso.
 */
function carregarApi(): Promise<void> {
  if (window.turnstile) return Promise.resolve()
  if (!apiPromise) {
    const script = document.createElement('script')
    apiScript = script
    apiPromise = new Promise<void>((resolve, reject) => {
      const falhou = () => {
        if (apiScript === script) descartarApi()
        reject(new Error('turnstile-not-loaded'))
      }
      // Com o mesmo endereço, o navegador reaproveita o pedido que ficou
      // pendurado, e a nova tentativa espera junto com ele
      script.src = apiRetries ? `${API_SRC}&retry=${apiRetries}` : API_SRC
      script.async = true
      // Há bloqueador que devolve um script vazio no lugar do verdadeiro
      script.onload = () => (window.turnstile ? resolve() : falhou())
      script.onerror = falhou
      document.head.appendChild(script)
    })
  }
  return apiPromise
}

/**
 * Em que pé está a verificação:
 * - `checking`: em andamento, sem nada a pedir à pessoa;
 * - `interactive`: a Cloudflare pede um clique;
 * - `slow`: passou do tempo normal;
 * - `failed`, `unsupported` e `not-loaded`: não deu certo, e a tela explica;
 * - `done`: confirmada.
 */
export type TurnstileStatus =
  | 'checking'
  | 'interactive'
  | 'slow'
  | 'failed'
  | 'unsupported'
  | 'not-loaded'
  | 'done'

/** O que a pessoa lê em cada caso; `clock` é a falha por relógio errado. */
const AVISOS: Partial<Record<TurnstileStatus | 'clock', { message: string }>> =
  {
    interactive: {
      message: 'Para continuar, conclua a verificação de segurança abaixo.',
    },
    slow: {
      message:
        'A verificação de segurança está demorando mais que o normal. Aguarde mais um pouco ou tente de novo.',
    },
    failed: {
      message:
        'A verificação de segurança não foi concluída. Tente de novo. Se continuar, desative a VPN e as extensões do navegador ou use outro navegador.',
    },
    unsupported: {
      message:
        'Este navegador não é compatível com a verificação de segurança. Atualize o navegador ou use outro.',
    },
    'not-loaded': {
      message:
        'A verificação de segurança não carregou. Um bloqueador de anúncios, o antivírus, a VPN ou a rede pode estar impedindo. Desative o bloqueio ou use outra rede e tente de novo.',
    },
    clock: {
      message:
        'A verificação de segurança não foi concluída porque a data ou a hora deste aparelho parece errada. Acerte o relógio e tente de novo.',
    },
  }

/** O código da Cloudflare para o relógio errado no aparelho. */
const CLOCK_ERROR = '200100'

/**
 * A verificação contra robôs (Cloudflare Turnstile). Quase sempre resolve
 * sozinha; quando desconfia, pede um clique. O token vale uma vez: depois de
 * cada envio, troque a `key` do componente para gerar outro.
 *
 * O quadro começa escondido (`interaction-only`). Na primeira falha, ou
 * passado o tempo normal, ele aparece junto do motivo e do "Tentar de novo":
 * antes, o botão da tela ficava travado sem explicação (30/12/2026).
 *
 * Sem `NEXT_PUBLIC_TURNSTILE_SITE_KEY` não mostra nada e entrega token vazio.
 */
export function Turnstile({
  action,
  onToken,
  onStatus,
  suporte,
}: {
  action: string
  onToken: (token: string | null) => void
  /** Para a tela dizer, no próprio botão, que está verificando. */
  onStatus?: (status: TurnstileStatus) => void
  /** O link do suporte; sem ele, o e-mail. */
  suporte?: string | null
}) {
  const container = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<TurnstileStatus>('checking')
  const [errorCode, setErrorCode] = useState('')
  const [visible, setVisible] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const onTokenRef = useRef(onToken)
  onTokenRef.current = onToken
  const onStatusRef = useRef(onStatus)
  onStatusRef.current = onStatus

  useEffect(() => {
    const sitekey = TURNSTILE_SITE_KEY
    if (!sitekey) return
    let active = true
    let widgetId: string | null = null

    carregarApi()
      .then(() => {
        if (!active || !container.current || !window.turnstile) return
        // O script chegou depois do aviso de que não tinha carregado
        setStatus((now) => (now === 'not-loaded' ? 'checking' : now))
        widgetId = window.turnstile.render(container.current, {
          sitekey,
          action,
          language: 'pt-br',
          theme: 'light',
          // Só aparece quando a Cloudflare pede um clique: no resto das vezes
          // resolve sozinha, sem ocupar espaço no cartão da entrada
          // (12/12/2026). Depois de uma falha ou demora, fica à vista
          appearance: visible ? 'always' : 'interaction-only',
          callback: (token) => {
            if (!active) return
            setErrorCode('')
            setStatus('done')
            onTokenRef.current(token)
          },
          'expired-callback': () => {
            if (!active) return
            setStatus('checking')
            onTokenRef.current(null)
          },
          'error-callback': (code) => {
            if (!active) return
            setErrorCode(code ? String(code) : '')
            setStatus('failed')
            setVisible(true)
            onTokenRef.current(null)
          },
          'before-interactive-callback': () => {
            if (active) setStatus('interactive')
          },
          'after-interactive-callback': () => {
            if (active)
              setStatus((now) => (now === 'interactive' ? 'checking' : now))
          },
          'unsupported-callback': () => {
            if (!active) return
            setStatus('unsupported')
            onTokenRef.current(null)
          },
        })
      })
      .catch(() => {
        if (active) setStatus('not-loaded')
      })

    return () => {
      active = false
      if (widgetId) window.turnstile?.remove(widgetId)
    }
  }, [action, visible, attempt])

  // A espera em silêncio tem prazo
  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || status !== 'checking') return
    const timer = setTimeout(() => {
      if (window.turnstile) {
        setStatus('slow')
        setVisible(true)
      } else {
        setStatus('not-loaded')
      }
    }, DEMORA_MS)
    return () => clearTimeout(timer)
  }, [status, attempt])

  useEffect(() => onStatusRef.current?.(status), [status])

  if (!TURNSTILE_SITE_KEY) return null

  const retry = () => {
    if (!window.turnstile) descartarApi()
    setErrorCode('')
    setStatus('checking')
    setVisible(true)
    setAttempt((n) => n + 1)
    onTokenRef.current(null)
  }

  const message =
    AVISOS[status === 'failed' && errorCode === CLOCK_ERROR ? 'clock' : status]
      ?.message
  const stuck =
    status === 'failed' || status === 'unsupported' || status === 'not-loaded'

  return (
    <div className="flex flex-col items-center gap-3 has-[>:only-child:empty]:hidden">
      {message && (
        <p
          role={stuck ? 'alert' : 'status'}
          className={cn(
            'text-center text-sm font-medium',
            stuck ? 'text-error' : 'text-gray-700',
          )}
        >
          {message}
        </p>
      )}
      {/* Sem altura reservada: o quadro só cresce quando precisa aparecer */}
      <div ref={container} className="flex justify-center empty:hidden" />
      {(stuck || status === 'slow') && (
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
          {status !== 'unsupported' && (
            <Button type="button" variant="outline" onClick={retry}>
              Tentar de novo
            </Button>
          )}
          <a
            href={suporte || 'mailto:suporte@atrupe.com.br'}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-semibold text-brand-700 hover:underline"
          >
            Falar com o suporte
          </a>
        </div>
      )}
      {stuck && errorCode && (
        <span className="text-xs text-gray-500">
          Código para o suporte: {errorCode}
        </span>
      )}
    </div>
  )
}
