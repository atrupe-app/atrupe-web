'use client'

import { useEffect, useRef } from 'react'
import { signIn } from 'next-auth/react'

import Loading from '@/app/loading'
import { navegadorAutomatizado } from '@/components/seguranca/Turnstile'

/** Para onde vai quem o ingresso não deixou entrar, pelo motivo. */
function destinationOf(code?: string): string {
  if (code === 'account_under_review') return '/conta-em-analise'
  if (code === 'suspicious_activity') return '/acesso-bloqueado'
  if (code === 'suspicious_activity_definitive') {
    return '/acesso-bloqueado?definitivo=1'
  }
  if (code === 'wrong_channel_estavel') return '/login?versao=estavel'
  return '/login?acesso=expirado'
}

/**
 * A chegada ao beta de quem clicou em "Entrar no beta" no endereço de sempre
 * (11/12/2026). O ingresso vem no fragmento do endereço (#t=…), que não vai a
 * servidor nenhum, e sai do endereço antes de ser usado. Ele vale uma vez e
 * por poucos minutos: a senha e a verificação contra robôs já foram feitas lá.
 */
export default function EnterBeta() {
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true

    const ticket = new URLSearchParams(window.location.hash.slice(1)).get('t')
    window.history.replaceState(null, '', window.location.pathname)

    const enter = async () => {
      if (!ticket) {
        window.location.replace('/login')
        return
      }
      const res = await signIn('credentials', {
        ticket,
        automation: navegadorAutomatizado() ? '1' : '',
        redirect: false,
      }).catch(() => null)
      // Navegação completa: o layout raiz é redesenhado já com a sessão
      window.location.replace(
        res?.ok && !res.error ? '/' : destinationOf(res?.code),
      )
    }
    enter()
  }, [])

  return <Loading />
}
