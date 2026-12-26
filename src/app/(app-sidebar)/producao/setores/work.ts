// A lista de trabalhos dos setores no LITE (área 9 §4.16; Maicol,
// 26/11/2026): a mesma etapa do item que a Agenda de entrega mostra no ícone.

import { getItem } from '@/actions/_cruds'

export type WorkItem = {
  id: string
  status: string
  notes: string | null
  fixed: boolean
  doneAt: string | null
  doneByName: string | null
  sector: {
    id: string
    name: string
    icon: string | null
    color: string | null
  }
  scheduleId: string
  scheduledDate: string
  addScheduleTime: boolean
  // Quando o orçamento foi aprovado (a ordem por fechamento, 26/12/2026)
  approvedAt?: string | null
  quotationId: string
  reference: string
  client: string | null
  description: string | null
  item: string
  // Os complementos do item que este setor faz (20/12/2026)
  complements?: string[]
  measure: string
  // O fluxo inteiro do item, só para ver: a etapa desta linha é a current
  flow: {
    id: string
    sector: {
      id: string
      name: string
      icon: string | null
      color: string | null
    }
    status: string
    current: boolean
  }[]
}

export type WorkList = {
  counts: Record<string, number>
  items: WorkItem[]
  // Os setores que a pessoa vê (26/12/2026); null = todos
  allowed?: string[] | null
}

export const WORK_QUERY = 'sector-work-list'

export type WorkOrder = 'delivery' | 'approval'

export const fetchWork = async (params: {
  stageId?: string
  view?: 'open' | 'done'
  order?: WorkOrder
}): Promise<WorkList> => {
  const res = await getItem({
    route: '/sale/production-stage/work-list',
    params: {
      ...(params.stageId ? { stageId: params.stageId } : {}),
      view: params.view ?? 'open',
      ...(params.order === 'approval' ? { order: 'approval' } : {}),
    },
  })
  if (!res.success) throw new Error(res.message || 'Erro ao carregar')
  // Só o formato esperado: um corpo de outro formato (erro, API de mentira da
  // fronteira) não derruba a tela no items.map
  const data = (res.data ?? {}) as Partial<WorkList>
  return {
    allowed: Array.isArray(data.allowed) ? data.allowed : null,
    counts:
      data.counts &&
      typeof data.counts === 'object' &&
      !Array.isArray(data.counts)
        ? data.counts
        : {},
    items: Array.isArray(data.items) ? data.items : [],
  }
}

// Entrega e Cliente Retira são do pedido, não setores de produção
export const DELIVERY_STAGE_NAMES = ['Entrega', 'Cliente Retira']

// O gerenciador simplificado do LITE (Maicol, 26/12/2026): quem acessa cada
// setor, quem é gerente de produção e o histórico das ações na etapa

export type AccessConfig = {
  people: { id: string; name: string; manager: boolean }[]
  sectors: {
    id: string
    name: string
    icon: string | null
    employeeIds: string[]
  }[]
}

export const ACCESS_QUERY = 'sector-access'

export const fetchAccess = async (): Promise<AccessConfig> => {
  const res = await getItem({ route: '/sale/production-stage/access' })
  if (!res.success) throw new Error(res.message || 'Erro ao carregar')
  const data = (res.data ?? {}) as Partial<AccessConfig>
  return {
    people: Array.isArray(data.people) ? data.people : [],
    sectors: Array.isArray(data.sectors) ? data.sectors : [],
  }
}

export type StageHistoryRow = {
  id: string
  fromStatus: string | null
  toStatus: string
  notes: string | null
  byName: string | null
  // Veio de uma conclusão agrupada: pela linha da ordem ou por vários
  // pedidos de uma vez
  grouped?: boolean
  createdAt: string
}

export const fetchHistory = async (id: string): Promise<StageHistoryRow[]> => {
  const res = await getItem({
    route: `/sale/production-stage/item/${id}/history`,
  })
  if (!res.success) throw new Error(res.message || 'Erro ao carregar')
  return Array.isArray(res.data) ? (res.data as StageHistoryRow[]) : []
}
