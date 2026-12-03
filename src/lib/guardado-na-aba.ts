'use client'

// Leituras fixas guardadas na aba (B2, 03/12/2026).
//
// O funcionário logado, a situação fiscal e as novidades saem em toda página
// carregada inteira (endereço direto, F5, aba nova), antes dos dados da tela.
// Navegando pelo menu, o react-query já as guarda; aqui elas ficam também na
// aba (sessionStorage), pelo mesmo prazo, e a página carregada de novo não
// pede outra vez. O guardado é de um usuário numa empresa (`dono`) e sai no
// logout.

import { useEffect, useState } from 'react'
import { useQueryClient, type QueryKey } from '@tanstack/react-query'

const PREFIXO = 'atrupe:guardado:'

type Guardado = { dono: string; em: number; dados: unknown }

/** Guarda na aba o resultado da leitura `chave`, do `dono`. */
export function guardarNaAba(chave: string, dono: string, dados: unknown) {
  try {
    const guardado: Guardado = { dono, em: Date.now(), dados }
    sessionStorage.setItem(PREFIXO + chave, JSON.stringify(guardado))
  } catch {
    // Aba sem sessionStorage (modo privado cheio, bloqueado): só não guarda
  }
}

/** Apaga tudo o que foi guardado na aba (logout). */
export function limparGuardadosDaAba() {
  try {
    for (const k of Object.keys(sessionStorage)) {
      if (k.startsWith(PREFIXO)) sessionStorage.removeItem(k)
    }
  } catch {
    // Sem sessionStorage, não há o que apagar
  }
}

/**
 * Põe no cache da `queryKey` o que a aba guardou da `chave`, se for do `dono`
 * e estiver dentro do `prazo`, com a hora em que foi lido (o react-query não
 * pede de novo antes do staleTime). Devolve `true` quando a leitura pode sair:
 * use em `enabled`. Depois da montagem, para o HTML do servidor bater com o
 * da primeira renderização no navegador.
 */
export function useGuardadoNaAba(
  queryKey: QueryKey,
  chave: string,
  dono: string | undefined,
  prazo: number,
) {
  const queryClient = useQueryClient()
  const [pronto, setPronto] = useState(false)
  const chaveDaQuery = JSON.stringify(queryKey)

  useEffect(() => {
    // Sem dono (sessão sem funcionário, como a do Super Admin), a leitura sai
    // sem o guardado
    try {
      const guardado: Guardado | null = dono
        ? JSON.parse(sessionStorage.getItem(PREFIXO + chave) ?? 'null')
        : null
      if (
        dono &&
        guardado &&
        guardado.dono === dono &&
        Date.now() - guardado.em < prazo &&
        queryClient.getQueryData(queryKey) === undefined
      ) {
        queryClient.setQueryData(queryKey, guardado.dados, {
          updatedAt: guardado.em,
        })
      }
    } catch {
      // Guardado ilegível: a leitura sai normalmente
    }
    setPronto(true)
    // A queryKey entra pela forma em texto, para não rodar a cada renderização
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chaveDaQuery, chave, dono, prazo, queryClient])

  return pronto
}
