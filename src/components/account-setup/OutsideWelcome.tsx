'use client'

// O que não aparece por cima da conversa de boas-vindas: a faixa do teste,
// enquanto ainda faltam dias.

import type { PropsWithChildren } from 'react'
import { usePathname } from 'next/navigation'

import { WELCOME_PAGE } from '@/config/routes'

export function OutsideWelcome({ children }: PropsWithChildren) {
  return usePathname() === WELCOME_PAGE ? null : <>{children}</>
}
