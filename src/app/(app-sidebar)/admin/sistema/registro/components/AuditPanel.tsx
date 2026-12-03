'use client'

// O registro do Super Admin (§B, 03/12/2026): a lista do que cada um fez,
// com filtros por pessoa, período e texto, o detalhe de cada ação (o que foi
// enviado, sem senhas nem chaves) e os Super Admins com o nível. Por
// enquanto todo Super Admin vê; a regra reserva ao Dono, e a limitação vem
// com as demais (Maicol, 03/12/2026).

import { useState } from 'react'
import { IconFilter, IconSearch } from '@tabler/icons-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { SelectBasic } from '@/components/common/form/FormSelect'
import { TablePagination } from '@/components/common/TablePagination'
import { useRouter } from '@/hooks/useRouter'
import { formatToLocaleDateTime } from '@/lib/formatDate'
import type {
  AuditFilters,
  AuditPage,
  AuditRow,
  SystemAdminRow,
} from '@/actions/systemAdminAudit'

const LEVEL = { OWNER: 'Dono', STAFF: 'Equipe' } as const
const TODOS = 'todos'

const METHOD_VARIANT: Record<string, 'emerald' | 'default' | 'error' | 'gray'> =
  {
    POST: 'emerald',
    PUT: 'default',
    PATCH: 'default',
    DELETE: 'error',
  }

interface Props {
  page: AuditPage | null
  users: SystemAdminRow[]
  searchParams: AuditFilters
  error: string | null
}

export function AuditPanel({ page, users, searchParams, error }: Props) {
  const router = useRouter()
  // O Select não aceita valor vazio: "todos" é o sem filtro
  const [userId, setUserId] = useState(searchParams.userId || TODOS)
  const [from, setFrom] = useState(searchParams.from ?? '')
  const [to, setTo] = useState(searchParams.to ?? '')
  const [q, setQ] = useState(searchParams.q ?? '')
  const [detail, setDetail] = useState<AuditRow | null>(null)

  const applyFilters = () => {
    const params = new URLSearchParams()
    if (userId && userId !== TODOS) params.set('userId', userId)
    if (from) params.set('from', from)
    if (to) params.set('to', to)
    if (q.trim()) params.set('q', q.trim())
    router.push(`/admin/sistema/registro?${params.toString()}`)
  }

  const rows = page?.data ?? []

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle>O que foi feito</CardTitle>
          <CardDescription>
            Toda ação que muda algo (criar, editar, apagar, liberar) feita por
            um Super Admin, em qualquer conta. Consultas não entram.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <SelectBasic
              name="userId"
              label="Quem"
              placeholder="Todos"
              className="flex-[1_0_180px]"
              value={userId}
              onChange={setUserId}
              options={[
                { value: TODOS, label: 'Todos' },
                ...users.map((user) => ({
                  value: user.id,
                  label: `${user.name} (${LEVEL[user.systemRole]})`,
                })),
              ]}
            />
            <div className="flex flex-col flex-[1_0_140px]">
              <Label htmlFor="registro-de">De</Label>
              <Input
                id="registro-de"
                type="date"
                value={from}
                onChange={(event) => setFrom(event.target.value)}
              />
            </div>
            <div className="flex flex-col flex-[1_0_140px]">
              <Label htmlFor="registro-ate">Até</Label>
              <Input
                id="registro-ate"
                type="date"
                value={to}
                onChange={(event) => setTo(event.target.value)}
              />
            </div>
            <div className="flex flex-col flex-[2_0_220px]">
              <Label htmlFor="registro-busca">Rota, ação ou e-mail</Label>
              <Input
                id="registro-busca"
                value={q}
                placeholder="Ex.: assign-manual, data-reset"
                onChange={(event) => setQ(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') applyFilters()
                }}
              />
            </div>
            <Button
              type="button"
              variant="neutralOutline"
              LeftIcon={IconFilter}
              onClick={applyFilters}
            >
              Filtrar
            </Button>
          </div>

          {error ? (
            <p className="text-sm text-error-700">{error}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Quando</TableHead>
                  <TableHead>Quem</TableHead>
                  <TableHead>Ação</TableHead>
                  <TableHead>Conta</TableHead>
                  <TableHead className="text-right">Resultado</TableHead>
                  <TableHead className="w-24" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-gray">
                      Nenhuma ação registrada neste filtro.
                    </TableCell>
                  </TableRow>
                )}
                {rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="whitespace-nowrap">
                      {formatToLocaleDateTime(row.createdAt)}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">
                          {row.userName || row.userEmail}
                        </span>
                        <span className="text-xs text-gray">
                          {row.systemRole ? LEVEL[row.systemRole] : 'Equipe'}
                          {row.userName ? ` · ${row.userEmail}` : ''}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <span className="flex items-center gap-2">
                          <Badge
                            variant={METHOD_VARIANT[row.method] ?? 'gray'}
                            size="sm"
                          >
                            {row.method}
                          </Badge>
                          <span className="break-all font-mono text-xs">
                            {row.path}
                          </span>
                        </span>
                        <span className="text-xs text-gray">{row.action}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {row.companyName ?? row.companyId ?? '-'}
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge
                        variant={
                          row.status && row.status >= 400 ? 'error' : 'emerald'
                        }
                        size="sm"
                      >
                        {row.status ?? '-'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="neutralGhost"
                        LeftIcon={IconSearch}
                        onClick={() => setDetail(row)}
                      >
                        Ver
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
        {page && page.lastPage > 1 && (
          <CardFooter>
            <TablePagination
              searchParams={searchParams as Record<string, string>}
              lastPage={page.lastPage}
            />
          </CardFooter>
        )}
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Super Admins</CardTitle>
          <CardDescription>
            Um usuário por pessoa. O nível identifica o Dono e a Equipe; por
            enquanto todos fazem tudo, e as limitações da Equipe vêm depois.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>E-mail</TableHead>
                <TableHead>Nível</TableHead>
                <TableHead>Situação</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">{user.name}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <Badge
                      variant={user.systemRole === 'OWNER' ? 'default' : 'gray'}
                      size="sm"
                    >
                      {LEVEL[user.systemRole]}
                    </Badge>
                  </TableCell>
                  <TableCell>{user.isActive ? 'Ativo' : 'Inativo'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={!!detail} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="sm:max-w-[720px]">
          <DialogHeader>
            <DialogTitle>Detalhe da ação</DialogTitle>
            <DialogDescription>
              {detail
                ? `${detail.method} ${detail.path} · ${detail.userName || detail.userEmail} · ${formatToLocaleDateTime(detail.createdAt)}`
                : ''}
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-3">
            {detail && (
              <>
                <p className="text-sm text-gray">
                  {detail.action}
                  {detail.ip ? ` · IP ${detail.ip}` : ''}
                  {detail.durationMs != null
                    ? ` · ${detail.durationMs} ms`
                    : ''}
                </p>
                {(
                  [
                    ['Rota', detail.params],
                    ['Filtros', detail.query],
                    ['Enviado', detail.body],
                  ] as const
                ).map(([label, value]) =>
                  value ? (
                    <div key={label}>
                      <p className="mb-1 text-sm font-semibold text-gray-700">
                        {label}
                      </p>
                      <pre className="max-h-64 overflow-auto rounded-lg bg-gray-100 p-3 text-xs">
                        {JSON.stringify(value, null, 2)}
                      </pre>
                    </div>
                  ) : null,
                )}
              </>
            )}
          </DialogBody>
        </DialogContent>
      </Dialog>
    </div>
  )
}
