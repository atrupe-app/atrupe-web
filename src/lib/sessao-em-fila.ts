'use client'

// O update() da sessão, um de cada vez (04/12/2026).
//
// Cada update() manda ao Auth.js os cookies daquele instante, e o Auth.js
// devolve o token novo: inteiro, se couber em 3.968 caracteres, ou em pedaços
// (.0, .1...), apagando os cookies que vieram no pedido. Dois update() ao
// mesmo tempo partem dos mesmos cookies: se um passa do limite e o outro
// não, um grava os pedaços e o outro grava o cookie inteiro sem saber deles,
// e o navegador fica com os dois. O Auth.js junta tudo na leitura, o token
// não abre, e a sessão cai no login. Aconteceu na conta FULL do e2e, com o
// token perto do limite, na primeira página depois de entrar, quando o
// provider busca o /user/me e o estado da empresa juntos. Na fila, cada
// update() sai com os cookies que o anterior deixou, e também não desfaz o
// que o anterior gravou. A trava do navegador (Web Locks) estende a fila às
// outras abas abertas, que dividem os mesmos cookies.

import { useSession } from 'next-auth/react'
import { useCallback } from 'react'

let fila: Promise<unknown> = Promise.resolve()

/** A tarefa com a trava das abas, quando o navegador tem. */
function comTrava<T>(tarefa: () => Promise<T>): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.locks?.request) {
    return navigator.locks.request('atrupe:sessao', tarefa) as Promise<T>
  }
  return tarefa()
}

/** Roda `tarefa` depois de todas as que entraram antes dela na fila. */
export function emFila<T>(tarefa: () => Promise<T>): Promise<T> {
  const vez = fila.then(
    () => comTrava(tarefa),
    () => comTrava(tarefa),
  )
  fila = vez.catch(() => null)
  return vez
}

/** O `update` do useSession(), na fila. */
export function useSessionUpdate() {
  const { update } = useSession()
  return useCallback(
    (data?: Parameters<typeof update>[0]) => emFila(() => update(data)),
    [update],
  )
}
