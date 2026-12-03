'use server'

// O registro do Super Admin (super-admin-atendimentos-e-usuarios.md §B,
// 03/12/2026): o que cada Super Admin fez, e quem são eles.

import apiInstance from '@/lib/api'

export type SystemRole = 'OWNER' | 'STAFF'

export interface AuditRow {
  id: string
  userId: string
  userEmail: string
  userName: string | null
  systemRole: SystemRole | null
  method: string
  path: string
  action: string
  companyId: string | null
  companyName: string | null
  params: unknown
  query: unknown
  body: unknown
  status: number | null
  ip: string | null
  durationMs: number | null
  createdAt: string
}

export interface AuditPage {
  data: AuditRow[]
  total: number
  page: number
  lastPage: number
}

export interface SystemAdminRow {
  id: string
  name: string
  email: string
  isActive: boolean
  systemRole: SystemRole
}

export interface AuditFilters {
  page?: string
  userId?: string
  from?: string
  to?: string
  q?: string
}

type Result<T> =
  | { success: true; data: T }
  | { success: false; message: string }

async function call<T>(
  request: (
    api: Awaited<ReturnType<typeof apiInstance>>,
  ) => Promise<{ data: T }>,
  fallback: string,
): Promise<Result<T>> {
  try {
    const api = await apiInstance()
    const res = await request(api)
    return { success: true, data: res.data }
  } catch (error) {
    const digest = (error as { digest?: unknown })?.digest
    if (typeof digest === 'string' && digest.startsWith('NEXT_REDIRECT')) {
      throw error
    }
    return { success: false, message: fallback }
  }
}

export const fetchSystemAdminAudit = async (filters: AuditFilters) =>
  call<AuditPage>(
    (api) =>
      api.get('/system-admin/audit', {
        params: {
          page: filters.page || undefined,
          limit: 50,
          userId: filters.userId || undefined,
          // O dia inteiro, no horário de Brasília
          from: filters.from ? `${filters.from}T00:00:00-03:00` : undefined,
          to: filters.to ? `${filters.to}T23:59:59-03:00` : undefined,
          q: filters.q || undefined,
        },
      }),
    'Não foi possível carregar o registro.',
  )

export const fetchSystemAdmins = async () =>
  call<SystemAdminRow[]>(
    (api) => api.get('/system-admin/audit/users'),
    'Não foi possível carregar os Super Admins.',
  )
