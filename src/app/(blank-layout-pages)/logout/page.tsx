'use client'

import { useEffect, useRef } from 'react'
import { signOut } from 'next-auth/react'

import Loading from '@/app/loading'
import { channelFromParam, channelUrl } from '@/config/channels'
import { betaEntryUrl, requestTicket, saveTicket } from '@/lib/ingresso-do-beta'

/**
 * Sai pela rota do NextAuth (/api/auth/signout), num fetch comum. Com server
 * action, o logout entrava na fila de actions do router atrás de outras: uma
 * que voltasse 401 recarregava esta página antes de ele rodar, e o cookie
 * nunca era apagado. A navegação de página inteira para /login descarta o
 * estado do cliente.
 *
 * Com `?versao=beta|estavel` (a empresa está no outro endereço do Atrupe),
 * o login mostra o motivo e o botão para o endereço certo. Com `&aceite=1`
 * (o administrador acabou de aceitar a entrada no beta na caixa de aviso),
 * a saída leva direto ao beta. Nos dois casos a pessoa entra lá já logada: o
 * ingresso é pedido antes de a sessão daqui acabar. O endereço vem da
 * configuração, e não da URL. Com `?motivo=analise` (a conta de teste foi suspensa para
 * análise), a saída leva à página que explica e oferece o suporte.
 */
export default function Logout() {
  // Uma saída só: a segunda pediria outro ingresso e navegaria de novo
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    const params = new URLSearchParams(window.location.search)
    const channel = channelFromParam(params.get('versao'))
    const accepted = channel === 'beta' && params.get('aceite') === '1'
    const target =
      params.get('motivo') === 'analise'
        ? '/conta-em-analise'
        : accepted
          ? `${channelUrl('beta')}?aceite=1`
          : channel
            ? `/login?versao=${channel}`
            : '/login'

    // A caixa de aviso fechada vale só para esta entrada: volta na próxima
    try {
      sessionStorage.removeItem('atrupe:guardado:aceite-fechado')
    } catch {
      // Sem sessionStorage, não há o que apagar
    }

    const leave = async () => {
      const ticket = channel === 'beta' ? await requestTicket() : null
      if (ticket && !accepted) saveTicket(ticket)
      await signOut({ redirect: false }).catch(() => null)
      window.location.replace(
        ticket && accepted ? betaEntryUrl(ticket) : target,
      )
    }
    leave()
  }, [])

  return <Loading />
}
