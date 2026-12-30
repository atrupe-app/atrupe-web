'use client'

// Entrar com Google ou Microsoft, como no protótipo da entrada (ago/2026),
// no login e no cadastro. Ligados ao servidor em 17/12/2026: o botão
// funciona quando o provedor está configurado no ambiente; sem isso, segue
// desativado, com "Em breve". O divisor abaixo leva o texto de cada tela.

import { useState } from 'react'
import { signIn } from 'next-auth/react'

import { safeRedirectPath } from '@/lib/safeRedirect'
import {
  COOKIE_DA_ORIGEM,
  type ProvedoresAtivos,
} from '@/lib/provedores-de-entrada'

const GoogleMark = () => (
  <svg viewBox="0 0 18 18" aria-hidden className="size-[18px]">
    <path
      fill="#4285F4"
      d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z"
    />
    <path
      fill="#34A853"
      d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z"
    />
    <path
      fill="#FBBC05"
      d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332Z"
    />
    <path
      fill="#EA4335"
      d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58Z"
    />
  </svg>
)

const MicrosoftMark = () => (
  <svg viewBox="0 0 21 21" aria-hidden className="size-[18px]">
    <rect x="1" y="1" width="9" height="9" fill="#f25022" />
    <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
    <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
    <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
  </svg>
)

const PROVIDERS = [
  {
    id: 'google',
    authId: 'google',
    label: 'Continuar com Google',
    short: 'Google',
    Mark: GoogleMark,
  },
  {
    id: 'microsoft',
    authId: 'microsoft-entra-id',
    label: 'Continuar com Microsoft',
    short: 'Microsoft',
    Mark: MicrosoftMark,
  },
] as const

const BUTTON =
  'flex h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-3 text-sm font-semibold text-gray-700 shadow-xs'
// Na mesma linha cada botão tem metade da largura: menos folga dos lados
const LADO_A_LADO = '!gap-1.5 !px-2'

export function SsoButtons({
  divider,
  origem,
  provedores,
  redirectTo,
  novo = false,
  ladoALado = false,
}: {
  /** Os dois botões na mesma linha, com o nome curto: para o cartão alto. */
  ladoALado?: boolean
  /** A conta acabou de nascer na outra versão: começa com o Academy ligado. */
  novo?: boolean
  divider: string
  /** A tela do clique: o e-mail sem conta abre o cadastro direto só nela. */
  origem: 'login' | 'cadastro'
  /** Os provedores configurados no ambiente; os outros ficam "Em breve". */
  provedores?: ProvedoresAtivos
  /** Para onde a pessoa ia antes de cair no login. */
  redirectTo?: string | null
}) {
  const [saindo, setSaindo] = useState<string | null>(null)

  const entrar = (authId: string) => {
    setSaindo(authId)
    // Lido pelo servidor na volta do provedor; vale só para este clique
    document.cookie = `${COOKIE_DA_ORIGEM}=${origem}; path=/; max-age=600; samesite=lax`
    const to = safeRedirectPath(redirectTo)
    const params = new URLSearchParams({
      ...(novo ? { novo: '1' } : {}),
      ...(to ? { to } : {}),
    }).toString()
    signIn(authId, {
      redirectTo: params ? `/entrada-provedor?${params}` : '/entrada-provedor',
    }).catch(() => setSaindo(null))
  }

  const algumEmBreve = PROVIDERS.some(({ id }) => !provedores?.[id])

  return (
    <div className={ladoALado ? 'mb-3.5' : 'mb-5'}>
      <div
        className={
          ladoALado
            ? 'grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2'
            : 'flex flex-col gap-2.5'
        }
      >
        {PROVIDERS.map(({ id, authId, label, short, Mark }) =>
          provedores?.[id] ? (
            <button
              key={id}
              type="button"
              disabled={saindo !== null}
              aria-busy={saindo === authId}
              aria-label={ladoALado ? label : undefined}
              onClick={() => entrar(authId)}
              className={`${BUTTON} ${ladoALado ? LADO_A_LADO : ''} transition-colors hover:bg-gray-50 disabled:cursor-wait disabled:opacity-60`}
            >
              <Mark />
              {ladoALado ? short : label}
            </button>
          ) : (
            <button
              key={id}
              type="button"
              disabled
              aria-label={ladoALado ? label : undefined}
              aria-describedby="sso-em-breve"
              className={`${BUTTON} ${ladoALado ? LADO_A_LADO : ''} cursor-not-allowed opacity-60`}
            >
              <span className="grayscale">
                <Mark />
              </span>
              {ladoALado ? short : label}
              <span
                className={`shrink-0 rounded-full bg-gray-100 py-0.5 text-xs font-medium text-gray-500 ${ladoALado ? 'px-1.5' : 'px-2'}`}
              >
                Em breve
              </span>
            </button>
          ),
        )}
      </div>
      {algumEmBreve && (
        <span id="sso-em-breve" className="sr-only">
          Entrar com Google ou Microsoft ainda não está disponível.
        </span>
      )}
      <div
        className={`flex items-center gap-3 text-xs text-gray-500 before:h-px before:flex-1 before:bg-gray-300 after:h-px after:flex-1 after:bg-gray-300 ${ladoALado ? 'mt-3' : 'mt-[22px]'}`}
      >
        {divider}
      </div>
    </div>
  )
}
