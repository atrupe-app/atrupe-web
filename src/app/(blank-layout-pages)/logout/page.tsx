'use client'

import { useEffect } from 'react'
import { signOut } from 'next-auth/react'

import Loading from '@/app/loading'
import { channelFromParam, channelUrl } from '@/config/channels'
import { limparGuardadosDaAba } from '@/lib/guardado-na-aba'

/**
 * Sai pela rota do NextAuth (/api/auth/signout), num fetch comum. Com server
 * action, o logout entrava na fila de actions do router atrás de outras: uma
 * que voltasse 401 recarregava esta página antes de ele rodar, e o cookie
 * nunca era apagado. A navegação de página inteira para /login descarta o
 * estado do cliente.
 *
 * Com `?versao=beta|estavel` (a empresa passou para a outra versão do
 * Atrupe), o login mostra o motivo e o botão para a versão certa. Com
 * `?motivo=analise` (a conta de teste foi suspensa para análise), a saída
 * leva à página que explica e oferece o suporte.
 */
export default function Logout() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const channel = channelFromParam(params.get('versao'))
    // Bloqueado por atividade suspeita (SEG-4): o login diz o motivo. A conta
    // de teste em análise vai à página do suporte. Logo depois do aceite da
    // entrada no beta (caixa de aviso), a saída leva direto ao login do beta;
    // o endereço vem da configuração, e não da URL.
    const target = params.has('bloqueado')
      ? params.get('bloqueado') === 'definitivo'
        ? '/acesso-bloqueado?definitivo=1'
        : '/acesso-bloqueado'
      : params.get('motivo') === 'analise'
        ? '/conta-em-analise'
        : channel === 'beta' && params.get('aceite') === '1'
          ? `${channelUrl('beta')}?aceite=1`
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
