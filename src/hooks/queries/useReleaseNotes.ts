'use client'

// As novidades do sistema (19/11/2026): o sino do topo, o aviso "O que mudou"
// do painel e a página Novidades. Rotas /release-notes da API.

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'

import { createItemNew, getItem } from '@/actions/_cruds'
import { acceptReleaseNote } from '@/actions/releaseNotes'
import { guardarNaAba, useGuardadoNaAba } from '@/lib/guardado-na-aba'

export type ReleaseItemKind = 'NEW' | 'IMPROVEMENT' | 'FIX'

export type ReleaseNote = {
  id: string
  title: string
  summary: string
  version: string | null
  /** O recurso (title, opcional) e o benefício (text) */
  items: { kind: ReleaseItemKind; title?: string | null; text: string }[]
  plans: string[]
  highlight: boolean
  publishedAt: string | null
  /** Exige o aceite do administrador ao abrir o sistema (04/12/2026) */
  requiresAcceptance?: boolean
  /** O contrato anexado: aceitar a novidade aceita esta versão */
  contractId?: string | null
  /** O que muda no contrato, como aparece na caixa de aviso */
  contractSummary?: string | null
  /** Ao aceitar, a empresa entra no beta, na hora */
  movesToNewVersion?: boolean
  /** Só na lista do cliente */
  seen?: boolean
}

/** A novidade que a empresa ainda precisa aceitar, com o contrato anexado. */
export type PendingRelease = ReleaseNote & {
  /**
   * Não é uma novidade: é o contrato inteiro, que a conta nova assina ao
   * entrar no beta (11/12/2026)
   */
  fullContract?: boolean
  contract: {
    id: string
    name: string
    version: number
    html: string
  } | null
}

export const RELEASE_PENDING_KEY = ['release-notes', 'pending']

export type ReleaseSummary = {
  unread: number
  /** A atualização que o painel anuncia, uma vez */
  announce: ReleaseNote | null
}

export const RELEASE_SUMMARY_KEY = ['release-notes', 'summary']
export const RELEASE_LIST_KEY = ['release-notes', 'list']

const PRAZO_DO_RESUMO = 10 * 60 * 1000

/** Quantas não vistas e a atualização a anunciar no painel. */
export function useReleaseSummary() {
  const { data: session } = useSession()
  const dono =
    session?.user?.employeeId &&
    `${session.user.employeeId}:${session.company?.id}`
  // Guardado na aba (B2): a página carregada de novo não pede outra vez
  const pronto = useGuardadoNaAba(
    RELEASE_SUMMARY_KEY,
    'novidades',
    dono,
    PRAZO_DO_RESUMO,
  )

  return useQuery({
    queryKey: RELEASE_SUMMARY_KEY,
    queryFn: async () => {
      const res = await getItem({ route: '/release-notes/summary' })
      const summary = res.success ? (res.data as ReleaseSummary) : null
      if (summary && dono) guardarNaAba('novidades', dono, summary)
      return summary
    },
    enabled: pronto,
    // A novidade sai quando o Super Admin publica: confere a cada 10 min
    staleTime: PRAZO_DO_RESUMO,
    refetchInterval: PRAZO_DO_RESUMO,
  })
}

/** As novidades do plano da empresa, das mais novas para as mais antigas. */
export function useReleaseNotes(enabled = true) {
  return useQuery({
    queryKey: RELEASE_LIST_KEY,
    queryFn: async () => {
      const res = await getItem({ route: '/release-notes' })
      return res.success ? ((res.data as ReleaseNote[]) ?? []) : []
    },
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}

/** Marcar vistas (o sino aberto) e anunciada (o aviso do painel fechado). */
export function useReleaseActions() {
  const queryClient = useQueryClient()
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: RELEASE_SUMMARY_KEY })
    queryClient.invalidateQueries({ queryKey: RELEASE_LIST_KEY })
  }
  return {
    markSeen: async (ids?: string[]) => {
      await createItemNew({
        route: '/release-notes/seen',
        data: ids?.length ? { ids } : {},
      })
      refresh()
    },
    markAnnounced: async (id: string) => {
      await createItemNew({
        route: `/release-notes/${id}/announced`,
        data: {},
      })
      refresh()
    },
  }
}

/**
 * A atualização que o administrador precisa aceitar ao abrir o sistema
 * (04/12/2026). Só para o administrador; os outros usuários nem perguntam.
 */
export function usePendingRelease(enabled: boolean) {
  return useQuery({
    queryKey: RELEASE_PENDING_KEY,
    queryFn: async () => {
      const res = await getItem({ route: '/release-notes/pending' })
      return res.success ? ((res.data as PendingRelease | null) ?? null) : null
    },
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}

/** O administrador aceita a atualização e o contrato anexado. */
export async function acceptRelease(id: string) {
  return acceptReleaseNote(id)
}
