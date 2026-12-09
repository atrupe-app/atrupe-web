'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'

// UI
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { TooltipProvider } from '@/components/ui/tooltip'

// Components
import { Topbar, type TabNavType } from '@/components/common/Topbar'
import { TableSkeleton } from '@/components/common/TableSkeleton'
import { ListDataStatusEmpty } from '@/components/common/TableEmptyState'
import { ActionButton } from '@/components/common/ActionButton'
import { ReviewDetailsDialog } from './ReviewDetailsDialog'
import { RulesDialog } from './RulesDialog'

// Actions
import { listarContasEmAnalise } from '@/actions/protecao-cadastro'

// Lib
import { formatToLocaleDateTime } from '@/lib/formatDate'
import { CONTAS_EM_ANALISE_KEY, MOTIVO_LABEL, formatarCelular } from './labels'

// Types
import type { ContaEmAnalise } from '@/types/protecao-cadastro'

// Icons
import { IconAdjustments, IconEye, IconRefresh } from '@tabler/icons-react'

const STATUS_DA_ABA: Record<string, 'BLOCKED' | 'RELEASED' | undefined> = {
  bloqueadas: 'BLOCKED',
  liberadas: 'RELEASED',
  todas: undefined,
}

const tabs: TabNavType[] = [
  { value: 'BLOCKED', tab: 'bloqueadas', label: 'Bloqueadas' },
  { value: 'RELEASED', tab: 'liberadas', label: 'Liberadas' },
  { value: 'ALL', tab: 'todas', label: 'Todas' },
]

/**
 * As contas de teste bloqueadas na primeira suspeita (proteção do cadastro,
 * 09/12/2026). O suporte confere os motivos e as telas abertas e libera; a
 * conta liberada não é bloqueada de novo pelas regras automáticas.
 */
export function Main({ status }: { status: string }) {
  const filtro = STATUS_DA_ABA[status] ?? 'BLOCKED'
  const [selecionada, setSelecionada] = useState<ContaEmAnalise | null>(null)
  const [regrasAbertas, setRegrasAbertas] = useState(false)

  const { data, isLoading, isRefetching, refetch } = useQuery({
    queryKey: [CONTAS_EM_ANALISE_KEY, filtro ?? 'ALL'],
    queryFn: async () => {
      const result = await listarContasEmAnalise(filtro)
      if (!result.success) throw new Error(result.message)
      return result.data ?? []
    },
  })
  const contas = data ?? []

  return (
    <div className="space-y-5">
      <Topbar
        title="Contas em análise"
        supportText="Contas de teste suspensas na primeira suspeita de uso indevido"
        label="Super Admin"
        tabs={tabs}
        activeTab={status}
        paramName="status"
        classNames={{ title: 'text-white', label: 'bg-[#FF4201]' }}
        secondaryCta={
          <Button
            variant="neutralLight"
            LeftIcon={IconAdjustments}
            onClick={() => setRegrasAbertas(true)}
          >
            Regras
          </Button>
        }
        primaryCta={
          <Button
            size="iconMd"
            variant="neutralLight"
            onClick={() => refetch()}
            RightIcon={IconRefresh}
            isLoading={isRefetching}
          />
        }
      />

      <Card>
        <CardContent className="pt-5">
          {isLoading ? (
            <TableSkeleton cols={7} rows={6} />
          ) : contas.length === 0 ? (
            <ListDataStatusEmpty title="Nenhuma conta nesta lista" />
          ) : (
            <div className="rounded-lg border border-gray-200">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead>Empresa</TableHead>
                    <TableHead>Cadastro</TableHead>
                    <TableHead>Motivos</TableHead>
                    <TableHead>Telas</TableHead>
                    <TableHead>Situação</TableHead>
                    <TableHead>Desde</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {contas.map((conta) => {
                    const motivos = Array.from(
                      new Set(conta.reasons.map((r) => r.code)),
                    )
                    return (
                      <TableRow key={conta.companyId}>
                        <TableCell>
                          <p className="font-medium text-gray-800">
                            {conta.companyName}
                          </p>
                          <p className="text-xs text-gray-500">
                            Criada em{' '}
                            {formatToLocaleDateTime(
                              conta.companyCreatedAt ?? undefined,
                            )}
                          </p>
                        </TableCell>
                        <TableCell>
                          <p className="text-sm text-gray-800">
                            {conta.signup?.email ?? '-'}
                          </p>
                          <p className="text-xs text-gray-500">
                            {formatarCelular(conta.signup?.phoneDigits ?? null)}
                            {conta.signup?.ipAddress
                              ? ` · ${conta.signup.ipAddress}`
                              : ''}
                          </p>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {motivos.map((code) => (
                              <Badge key={code} variant="warningLight">
                                {MOTIVO_LABEL[code] ?? code}
                              </Badge>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell>{conta.screensOpened}</TableCell>
                        <TableCell>
                          <Badge
                            status
                            variant={
                              conta.status === 'BLOCKED'
                                ? 'errorLight'
                                : 'successLight'
                            }
                          >
                            {conta.status === 'BLOCKED'
                              ? 'Bloqueada'
                              : 'Liberada'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-gray-700">
                          {formatToLocaleDateTime(
                            (conta.status === 'BLOCKED'
                              ? conta.blockedAt
                              : conta.releasedAt) ?? undefined,
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <TooltipProvider>
                            <ActionButton
                              Icon={IconEye}
                              tooltip="Ver e decidir"
                              onClick={() => setSelecionada(conta)}
                            />
                          </TooltipProvider>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <ReviewDetailsDialog
        conta={selecionada}
        onOpenChange={(open) => !open && setSelecionada(null)}
      />
      <RulesDialog open={regrasAbertas} onOpenChange={setRegrasAbertas} />
    </div>
  )
}
