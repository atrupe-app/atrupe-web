'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'

import { registrarTela } from '@/actions/protecao-cadastro'
import { navegadorAutomatizado } from './Turnstile'

/**
 * Registra cada tela aberta (o caminho, sem a busca) e se o navegador é
 * controlado por programa. Se for, o backend bloqueia a empresa e a ação leva
 * ao /logout e à tela do acesso bloqueado.
 */
export function TrialWatchClient() {
  const pathname = usePathname()
  const last = useRef<string | null>(null)

  useEffect(() => {
    if (!pathname || last.current === pathname) return
    last.current = pathname
    registrarTela(pathname, navegadorAutomatizado()).catch(() => null)
  }, [pathname])

  return null
}
