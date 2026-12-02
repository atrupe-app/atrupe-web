'use client'

// O estado de cada item dos hubs de configuração (26/11/2026): quanto já
// está cadastrado, ou "Não configurado" quando falta. Lê as mesmas rotas de
// contagem e listas que as telas de cada item já usam; o hub só mostra.

import { useQuery } from '@tanstack/react-query'
import { getDataOld } from '@/actions/_cruds'

export type SettingStatus = { label: string; tone: 'ok' | 'attention' }

type Payload = {
  data?: unknown[]
  ACTIVES?: number
  ACTIVE?: number
  TOTAL?: number
}

// Quantos ativos há: contagem quando a rota dá, senão o tamanho da lista
const countOf = (payload: Payload | undefined) => {
  if (!payload) return undefined
  if (typeof payload.ACTIVES === 'number') return payload.ACTIVES
  if (typeof payload.ACTIVE === 'number') return payload.ACTIVE
  if (Array.isArray(payload.data)) return payload.data.length
  if (typeof payload.TOTAL === 'number') return payload.TOTAL
  return undefined
}

// A resposta da rota, na mesma chave do estado: o micrográfico do cartão lê
// o mesmo dado, sem outra requisição
export function useSettingPayload(route: string, enabled = true) {
  const { data } = useQuery({
    enabled,
    staleTime: 60_000,
    queryKey: ['setting-status', route],
    queryFn: () => getDataOld({ route, perPage: '999' }),
  })
  return data as Record<string, unknown> | undefined
}

export function useSettingStatus(
  route: string,
  words: { one: string; many: string },
  enabled = true,
): SettingStatus | undefined {
  const data = useSettingPayload(route, enabled)
  const count = countOf(data as Payload | undefined)
  if (count === undefined) return undefined
  if (count === 0) return { label: 'Não configurado', tone: 'attention' }
  return {
    label: `${count} ${count === 1 ? words.one : words.many}`,
    tone: 'ok',
  }
}
