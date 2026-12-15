/* eslint-disable  @typescript-eslint/no-explicit-any */

// Leituras das telas pela rota GET /api/leitura (B1, 03/12/2026).
//
// O Next.js 14 manda uma server action por vez: uma tela com 15 leituras
// esperava cada uma terminar (cerca de 0,35 s cada) antes de mandar a próxima.
// Uma leitura embrulhada aqui, chamada no navegador, vai pela rota GET, e os
// pedidos de uma tela saem juntos. Chamada no servidor (páginas, outras
// actions, rotas), roda a função direto, como antes. A rota só chama o que
// está em src/app/api/leitura/leituras.ts.

import { avisarRecusaDeLeitura } from '@/lib/recusa-de-leitura'

async function lerPelaRota(chave: string, args: unknown[]): Promise<any> {
  const query = new URLSearchParams({ f: chave, a: JSON.stringify(args) })
  const res = await fetch(`/api/leitura?${query}`, { cache: 'no-store' })
  const corpo = await res.json().catch(() => null)

  // A sessão acabou ou a conta foi bloqueada: a API mandou para o /logout,
  // como a server action fazia
  if (corpo?.redirecionar) {
    window.location.assign(corpo.redirecionar)
    return new Promise(() => {})
  }
  if (!res.ok || !corpo) {
    throw new Error(corpo?.message || 'Não deu para carregar os dados.')
  }
  // Uma leitura antiga foi recusada por permissão e devolveu vazio: o aviso
  // diz qual permissão falta (lib/recusa-de-leitura.ts)
  if (corpo.recusa) avisarRecusaDeLeitura(corpo.recusa)
  return corpo.resultado
}

/** A leitura `noServidor`, que no navegador vai pela rota com a chave dada. */
export function pelaRota<A extends unknown[], R>(
  chave: string,
  noServidor: (...args: A) => Promise<R>,
): (...args: A) => Promise<R> {
  return (...args) =>
    typeof window === 'undefined'
      ? noServidor(...args)
      : lerPelaRota(chave, args)
}
