'use client'

import { useEffect } from 'react'
import { signOut } from 'next-auth/react'

import Loading from '@/app/loading'
import { channelFromParam, channelUrl } from '@/config/channels'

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
 * a saída leva direto ao login do beta. O endereço vem da configuração, e
 * não da URL. Com `?motivo=analise` (a conta de teste foi suspensa para
 * análise), a saída leva à página que explica e oferece o suporte.
 */
export default function Logout() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const channel = channelFromParam(params.get('versao'))
    const target =
      params.get('motivo') === 'analise'
        ? '/conta-em-analise'
        : channel === 'beta' && params.get('aceite') === '1'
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

    signOut({ redirect: false })
      .catch(() => null)
      .finally(() => window.location.replace(target))
  }, [])

  return <Loading />
}
