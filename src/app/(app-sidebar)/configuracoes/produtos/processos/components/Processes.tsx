'use client'

// A lista de processos (MS-11): cada processo é uma etapa produtiva de um
// setor, no mesmo formato da etapa da composição do produto. A categoria
// (acabamento, serviço de máquina, primário) sai do que o processo tem.

// React / Next
import { Fragment, useState } from 'react'

// UI
import {
  Table,
  TableRow,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
} from '@/components/ui/table'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { Icon } from '@/components/ui/icon'
import { Card, CardContent, CardFooter } from '@/components/ui/card'

// Components
import { Topbar, type TabNavType } from '@/components/common/Topbar'
import { ProcessDialog, NewProcessTriggerButton } from './NewProcess'
import { ActionButton } from '@/components/common/ActionButton'
import { TableSkeletonRows } from '@/components/common/TableSkeleton'
import { PermissionGate } from '@/components/common/PermissionGate'
import { SectorIcon } from '@/components/common/SectorIcon'
import { ListDataTotalEmpty } from '@/components/common/TableEmptyState'

// Types
import type { SearchParamsType } from '@/types/coreTypes'

// Actions
import { getProcessList } from '@/actions/processes'

// Hooks / Store / Consts

// Third-party
import { useQuery } from '@tanstack/react-query'

// Icons
import {
  IconAlertTriangle,
  IconListCheck,
  IconStack2,
} from '@tabler/icons-react'

// Utils

export function Processes({ searchParams }: SearchParamsType) {
  // Os mesmos diálogos do produto: criar, editar e, depois de criar, reabrir
  // na Composição
  const [openDialog, setOpenDialog] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const { data, isLoading } = useQuery({
    queryKey: ['process-list'],
    queryFn: () => getProcessList(),
  })

  const status = searchParams?.status === 'inativos' ? 'inativos' : 'ativos'
  const all = data?.data || []
  const processes = all.filter((item) =>
    status === 'ativos' ? item.active : !item.active,
  )
  const sectors = Array.from(new Set(processes.map((item) => item.sector)))

  // As abas no Topbar, como em Produtos
  const tabs: TabNavType[] = [
    {
      value: 'ativos',
      tab: 'ativos',
      label: 'Ativos',
      count: all.filter((item) => item.active).length,
    },
    {
      value: 'inativos',
      tab: 'inativos',
      label: 'Inativos',
      count: all.filter((item) => !item.active).length,
    },
  ]

  return (
    <TooltipProvider>
      <div className="space-y-5">
        <Topbar
          title="Processos"
          tabs={tabs}
          activeTab={status}
          paramName="status"
          countsLoading={isLoading}
          supportText="Etapas produtivas de cada setor, com os recursos e o tempo que usam"
          primaryCta={
            <PermissionGate permissions={['product_settings:composition:edit']}>
              <NewProcessTriggerButton
                onOpenChange={() => setOpenDialog('new-process')}
              />
            </PermissionGate>
          }
        />

        <Card>
          {!isLoading && !processes.length ? (
            <ListDataTotalEmpty
              icon={IconListCheck}
              title={
                status === 'ativos'
                  ? 'Nenhum processo ativo'
                  : 'Nenhum processo inativo'
              }
              description="O processo é a etapa de um setor que se repete em vários produtos: a impressão, a bainha, o ilhós."
            />
          ) : (
            <>
              <CardContent>
                {/* A lista enxuta (Maicol, 30/12/2026): o nome do processo e os
                    ícones. O que ele usa, a tarefa e como vende ficam na
                    página do processo */}
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50">
                      <TableHead>Processo</TableHead>
                      <TableHead className="w-[96px]" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      <TableSkeletonRows cols={2} rows={6} />
                    ) : (
                      sectors.map((sector) => (
                        <Fragment key={sector}>
                          <TableRow className="bg-gray-50 hover:bg-gray-50">
                            <TableCell colSpan={2}>
                              {/* eslint-disable-next-line no-restricted-syntax -- título do setor 1 px acima do nome do processo, pedido do Maicol em 31/12/2026 */}
                              <span className="flex items-center gap-2 text-[15px] font-semibold text-gray-900">
                                <SectorIcon name={sector} size="sm" />
                                {sector}
                              </span>
                            </TableCell>
                          </TableRow>
                          {processes
                            .filter((item) => item.sector === sector)
                            .map((process) => (
                              <TableRow key={process.id}>
                                <TableCell>
                                  <span className="flex items-center gap-2">
                                    <span className="font-medium">
                                      {process.name}
                                    </span>
                                    {/* O único aviso que fica na linha. A
                                        dica diz o motivo e onde resolver
                                        (Maicol, 30/12/2026): sem nenhuma
                                        linha, ou com linha sem o item */}
                                    {process.incomplete && (
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <span className="inline-flex text-warning-600">
                                            <Icon
                                              icon={IconAlertTriangle}
                                              size="sm"
                                              label={
                                                process.lines === 0
                                                  ? 'Processo sem composição'
                                                  : 'Composição com linha sem item'
                                              }
                                            />
                                          </span>
                                        </TooltipTrigger>
                                        <TooltipContent className="max-w-[280px]">
                                          {process.lines === 0
                                            ? 'Este processo ainda não tem composição. Clique nas camadas, no fim da linha, e acrescente a máquina, o material e a mão de obra que ele usa.'
                                            : 'Há linha da composição sem o item escolhido. Clique nas camadas, no fim da linha, e escolha o item de cada recurso.'}
                                        </TooltipContent>
                                      </Tooltip>
                                    )}
                                  </span>
                                </TableCell>
                                <TableCell>
                                  <div className="flex justify-end gap-1">
                                    {/* Como na linha do produto: a página
                                      da composição e o lápis do diálogo */}
                                    <ActionButton
                                      Icon={IconStack2}
                                      tooltip={`Composição de ${process.name}`}
                                      link={`/configuracoes/produtos/processos/${process.id}`}
                                    />
                                    <PermissionGate
                                      permissions={[
                                        'product_settings:composition:edit',
                                      ]}
                                    >
                                      <NewProcessTriggerButton
                                        editMode
                                        onOpenChange={() => {
                                          setSelectedId(process.id)
                                          setOpenDialog('edit-process')
                                        }}
                                      />
                                    </PermissionGate>
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                        </Fragment>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
              {!isLoading && (
                <CardFooter className="text-sm text-gray">
                  {processes.length}{' '}
                  {processes.length === 1 ? 'processo' : 'processos'}
                </CardFooter>
              )}
            </>
          )}
        </Card>
      </div>

      <ProcessDialog
        open={openDialog === 'new-process'}
        onOpenChange={() => setOpenDialog('')}
        onCreated={(id) => {
          // Criou, reabre na Composição para montar as linhas (CP-16)
          setTimeout(() => {
            setSelectedId(id)
            setOpenDialog('compose-process')
          }, 300)
        }}
      />
      <ProcessDialog
        open={openDialog === 'edit-process' || openDialog === 'compose-process'}
        editMode
        processId={selectedId}
        initialTab={
          openDialog === 'compose-process' ? 'composition' : 'general'
        }
        onOpenChange={(open) => {
          if (!open) {
            setOpenDialog('')
            setSelectedId('')
          }
        }}
      />
    </TooltipProvider>
  )
}
