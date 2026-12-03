'use client'

import { useEffect } from 'react'
import { signOut } from 'next-auth/react'

import Loading from '@/app/loading'
import { channelFromParam } from '@/config/channels'
import { limparGuardadosDaAba } from '@/lib/guardado-na-aba'

/**
 * Sai pela rota do NextAuth (/api/auth/signout), num fetch comum. Com server
 * action, o logout entrava na fila de actions do router atrás de outras: uma
 * que voltasse 401 recarregava esta página antes de ele rodar, e o cookie
 * nunca era apagado. A navegação de página inteira para /login descarta o
 * estado do cliente.
 *
 * Com `?versao=beta|estavel` (a empresa passou para a outra versão do
 * Atrupe), o login mostra o motivo e o botão para a versão certa.
 */
export default function Logout() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const channel = channelFromParam(params.get('versao'))
    // Bloqueado por atividade suspeita (SEG-4): o login diz o motivo
    const target = params.has('bloqueado')
      ? '/login?bloqueado=1'
      : channel
        ? `/login?versao=${channel}`
        : '/login'

    // O que a aba guardou da conta (funcionário, novidades) sai com ela
    limparGuardadosDaAba()
    signOut({ redirect: false })
      .catch(() => null)
      .finally(() => window.location.replace(target))
  }, [])

  return <Loading />
}
