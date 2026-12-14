'use client'

import Script from 'next/script'
import { useCallback, useEffect, useRef, useState } from 'react'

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
      'error-callback'?: () => void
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

/**
 * A verificação contra robôs (Cloudflare Turnstile). Quase sempre resolve
 * sozinha; quando desconfia, pede um clique. O token vale uma vez: depois de
 * cada envio, troque a `key` do componente para gerar outro.
 *
 * Sem `NEXT_PUBLIC_TURNSTILE_SITE_KEY` não mostra nada e entrega token vazio.
 */
export function Turnstile({
  action,
  onToken,
}: {
  action: string
  onToken: (token: string | null) => void
}) {
  const container = useRef<HTMLDivElement>(null)
  const widgetId = useRef<string | null>(null)
  const [loaded, setLoaded] = useState(
    () => typeof window !== 'undefined' && !!window.turnstile,
  )
  const onTokenRef = useRef(onToken)
  onTokenRef.current = onToken

  const render = useCallback(() => {
    if (!TURNSTILE_SITE_KEY || !container.current || !window.turnstile) return
    if (widgetId.current) return
    widgetId.current = window.turnstile.render(container.current, {
      sitekey: TURNSTILE_SITE_KEY,
      action,
      language: 'pt-br',
      theme: 'light',
      // Só aparece quando a Cloudflare pede um clique: no resto das vezes
      // resolve sozinha, sem ocupar espaço no cartão da entrada (12/12/2026)
      appearance: 'interaction-only',
      callback: (token) => onTokenRef.current(token),
      'expired-callback': () => onTokenRef.current(null),
      'error-callback': () => onTokenRef.current(null),
    })
  }, [action])

  useEffect(() => {
    if (loaded) render()
    return () => {
      if (widgetId.current && window.turnstile) {
        window.turnstile.remove(widgetId.current)
      }
      widgetId.current = null
    }
  }, [loaded, render])

  if (!TURNSTILE_SITE_KEY) return null

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onReady={() => setLoaded(true)}
      />
      {/* Sem altura reservada: o quadro só cresce quando pede o clique */}
      <div ref={container} className="flex justify-center empty:hidden" />
    </>
  )
}
