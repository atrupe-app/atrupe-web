'use client'

import { useEffect, useRef } from 'react'

import Loading from '@/app/loading'
import { safeRedirectPath } from '@/lib/safeRedirect'

/**
 * A chegada de quem entrou pelo Google ou pela Microsoft (17/12/2026). A
 * sessão já existe; aqui se decide o destino, como o formulário de login faz
 * depois da senha: o endereço que a pessoa pediu, ou o Academy para quem o
 * deixou ligado. A conta que acabou de nascer (`?novo=1`) começa com o
 * Academy ligado, como no cadastro por e-mail.
 */
export default function ProviderArrival() {
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true

    const params = new URLSearchParams(window.location.search)
    const destination = safeRedirectPath(params.get('to'))
    const isNew = params.get('novo') === '1'

    const enter = async () => {
      const { getSession } = await import('next-auth/react')
      // Sem o aviso às abas (lib/cookies-da-sessao.ts), como no login
      const session = await getSession({ broadcast: false })
      const userId = session?.user?.userId
      if (!userId) {
        window.location.replace('/login')
        return
      }
      const academyPrefs = JSON.parse(
        localStorage.getItem('academyPreferences') || '{}',
      )
      if (isNew) {
        academyPrefs[userId] = true
        localStorage.setItem('academyPreferences', JSON.stringify(academyPrefs))
      }
      // Navegação completa: o layout raiz é redesenhado já com a sessão
      window.location.replace(
        destination ?? (academyPrefs[userId] === true ? '/academy/start' : '/'),
      )
    }
    enter()
  }, [])

  return <Loading />
}
