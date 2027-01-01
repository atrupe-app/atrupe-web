'use client'

import { useCallback, useSyncExternalStore } from 'react'

/** Responde se a tela atende à consulta; no servidor, a resposta é não. */
export function useMediaQuery(query: string) {
  const subscribe = useCallback(
    (notify: () => void) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', notify)
      return () => list.removeEventListener('change', notify)
    },
    [query],
  )
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  )
}

// Abaixo do lg o menu vira gaveta, e a tela é a do celular
export const PHONE_QUERY = '(max-width: 1023px)'
