'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'

import { registrarTela } from '@/actions/protecao-cadastro'
import { navegadorAutomatizado } from './Turnstile'

/**
 * Registra cada tela aberta (o caminho, sem a busca). Na suspeita, o backend
 * bloqueia a conta e a ação leva ao /logout?motivo=analise.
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
