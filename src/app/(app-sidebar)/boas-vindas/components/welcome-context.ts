'use client'

// O que as telas da conversa de boas-vindas dividem: o progresso da conta, a
// ida para a próxima pergunta e o que muda no celular ou sem a IA.

import {
  createContext,
  useContext,
  type MutableRefObject,
  type ReactNode,
} from 'react'

import type {
  SetupProgress,
  SetupStep,
  SetupSteps,
} from '@/types/account-setup'

/** A tela da conversa: a chegada, um dos passos ou o fechamento. */
export type WelcomeView = 'arrival' | SetupStep | 'closing'

export interface WelcomeContextValue {
  setup: SetupProgress
  steps: SetupSteps
  phone: boolean
  // A IA responde nesta conta agora; sem ela, a conversa segue nos campos
  ai: boolean
  firstName: string
  // O nome inteiro, que a proposta mostra como vendedor
  seller: string
  company: string
  // O que acabou de ser aplicado, no alto da pergunta seguinte
  note: ReactNode
  later: () => void
  go: (view: WelcomeView) => void
  // Guarda o progresso que a API devolveu e abre a pergunta seguinte. Nulo
  // quando a gravação foi pela rota de outra tela: aí ele é buscado
  finish: (progress: SetupProgress | null, note?: ReactNode) => Promise<void>
  // O último passo termina no painel
  leave: (progress: SetupProgress) => void
  // "Pular por agora"; na empresa, o "Ainda não tenho CNPJ"
  skip: (step: SetupStep, withoutCnpj?: boolean) => Promise<void>
  skipping: boolean
  // A conversa livre é uma só, de uma pergunta à outra
  chat: MutableRefObject<string | undefined>
}

export const WelcomeContext = createContext<WelcomeContextValue | null>(null)

export function useWelcome() {
  const value = useContext(WelcomeContext)
  if (!value) throw new Error('WelcomeContext')
  return value
}
