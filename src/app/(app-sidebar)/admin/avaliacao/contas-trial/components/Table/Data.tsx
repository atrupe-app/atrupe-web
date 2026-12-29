'use client'

// React
import Image from 'next/image'
import { Fragment, useState } from 'react'

// Components
import { ChangeStatusDialog } from '../ChangeStatusDialog'
import { DeleteAccountDialog } from '../DeleteAccountDialog'
import { ActionButton } from '@/components/common/ActionButton'
import { TableSkeletonRows } from '@/components/common/TableSkeleton'
import { FetchingRegion } from '@/components/common/FetchingRegion'
import { EditTrialAccountDialog } from '../EditTrialAccountDialog'
import { TablePagination } from '@/components/common/TablePagination'
import { FilteredDataEmpty } from '@/components/common/TableEmptyState'
import { TrialAccountHistoryDialog } from '../TrialAccountHistoryDialog'
import { UpgradeTrialAccountDialog } from '../UpgradeTrialAccountDialog'

// UI
import {
  Table,
  TableRow,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
} from '@/components/ui/table'
import { TooltipProvider } from '@/components/ui/tooltip'
import { CardFooter, CardContent } from '@/components/ui/card'

// Types
import { SearchParamsType } from '@/types/coreTypes'
import type { TabNavType } from '@/components/common/Topbar'

// Actions
import { getData } from '@/actions/_cruds'

// Libs
import type { OrigemNaLista } from '@/lib/origem-do-cadastro'
import { OrigemCell } from '@/app/(app-sidebar)/admin/components/OrigemDoCadastro'
import { UltimoAcessoCell } from '@/app/(app-sidebar)/admin/components/UltimoAcesso'

// Libs
import { maskCpfCnpj } from '@/lib/utils'
import { formatToWeekDate } from '@/lib/formatDate'

// Third-party
import { useQuery, keepPreviousData } from '@tanstack/react-query'

// Icons
import { LogoAtrupe } from '@/assets/logos'
import {
  IconTrash,
  IconPencil,
  IconHistory,
  IconSettings,
  IconBuildingStore,
} from '@tabler/icons-react'
import { ICON_SIZE, ICON_STROKE } from '@/components/ui/icon'

interface Props extends SearchParamsType {
  tabs?: TabNavType[]
  searchDescription?: string
}

export interface TrialAccountItem {
  subscriptionId: string
  avatar?: string
  company?: {
    id: string
    name: string
  }
  displayName?: string
  code?: string
  document?: string
  userName?: string
  phone?: string
  email?: string
  trialPeriod?: string
  createdAt?: string
  stateId?: string
  cityId?: string
  /** De qual anúncio ou canal o cadastro veio. */
  origin?: OrigemNaLista | null
  /** O acesso mais recente de um usuário da empresa. */
  lastAccessAt?: string | null
  /** Falso na conta anterior ao registro do acesso: pode ter acessado. */
  lastAccessKnown?: boolean
}

interface GroupedData {
  date: string
  data: TrialAccountItem[]
}

export function Data({ searchParams, searchDescription }: Props) {
  const [rowData, setRowData] = useState<TrialAccountItem | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isHistoryDialogOpen, setIsHistoryDialogOpen] = useState(false)
  const [isUpgradeDialogOpen, setIsUpgradeDialogOpen] = useState(false)
  const [isChangeStatusDialogOpen, setIsChangeStatusDialogOpen] =
    useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)

  const filters = { ...searchParams }
  const currentStatus = searchParams.status

  const { data, isLoading, isPlaceholderData } = useQuery({
    staleTime: Infinity,
    // Filtro, busca e página mantêm a lista anterior até a nova chegar
    placeholderData: keepPreviousData,
    queryKey: ['trial-accounts-list', searchParams],
    queryFn: () =>
      getData({ route: '/subscriptions/trial-companies', filters }),
  })

  const dataArray: GroupedData[] = data?.data || []
  const hasData = dataArray.length

  return (
    <>
      <CardContent>
        <FetchingRegion isFetching={isPlaceholderData}>
          {isLoading || hasData ? (
            <>
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead>Conta</TableHead>
                    <TableHead>Usuário</TableHead>
                    <TableHead>Contato</TableHead>
                    <TableHead>Origem</TableHead>
                    <TableHead>Último acesso</TableHead>
                    <TableHead>Período de teste</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableSkeletonRows cols={7} />
                  ) : (
                    dataArray.map((group) => (
                      <Fragment key={group.date || 'sem-data'}>
                        {/* Pelo último acesso, a lista vem sem a divisão por dia. */}
                        {group.date ? (
                          <TableRow className="bg-gray-100">
                            <TableCell
                              colSpan={7}
                              className="text-gray font-medium text-xs py-3"
                            >
                              {formatToWeekDate(group.date)}
                            </TableCell>
                          </TableRow>
                        ) : null}
                        {group?.data?.length
                          ? group?.data.map((item) => {
                              return (
                                <TableRow key={item?.subscriptionId}>
                                  {/* Conta */}
                                  <TableCell>
                                    <div className="flex items-center gap-3">
                                      <div className="relative w-12 h-12 rounded-md overflow-hidden flex-shrink-0 bg-gray-100">
                                        {item?.avatar ? (
                                          <Image
                                            src={item.avatar}
                                            alt={
                                              item?.company?.name || 'Avatar'
                                            }
                                            fill
                                            className="object-cover p-1"
                                          />
                                        ) : (
                                          <div className="w-full h-full flex items-center justify-center bg-gray-200">
                                            <IconBuildingStore
                                              aria-hidden
                                              size={ICON_SIZE.lg}
                                              stroke={ICON_STROKE.lg}
                                              className="text-gray-400"
                                            />
                                          </div>
                                        )}
                                      </div>
                                      <div>
                                        <p className="font-medium text-sm">
                                          {item?.company?.name || '-'}
                                        </p>
                                        <p className="text-xs text-gray-600">
                                          {`${item?.code} - ${maskCpfCnpj(item?.document || '')}`}
                                        </p>
                                      </div>
                                    </div>
                                  </TableCell>
                                  {/* Usuário */}
                                  <TableCell>
                                    <p className="text-sm text-gray-700">
                                      {item?.userName || '-'}
                                    </p>
                                  </TableCell>
                                  {/* Contato */}
                                  <TableCell>
                                    <div className="text-sm">
                                      <p className="text-gray-700">
                                        {item?.phone || '00 00000-0000'}
                                      </p>
                                      <p className="text-gray-600">
                                        {item?.email || 'contato@email.com.br'}
                                      </p>
                                    </div>
                                  </TableCell>
                                  {/* Origem */}
                                  <TableCell>
                                    <OrigemCell origem={item?.origin} />
                                  </TableCell>
                                  {/* Último acesso da empresa */}
                                  <TableCell>
                                    <UltimoAcessoCell
                                      em={item?.lastAccessAt}
                                      conhecido={item?.lastAccessKnown}
                                    />
                                  </TableCell>
                                  {/* Período de teste */}
                                  <TableCell>
                                    <p className="text-sm text-gray-700 text-nowrap">
                                      {item?.trialPeriod || '-'}
                                    </p>
                                  </TableCell>
                                  {/* Ações */}
                                  <TableCell>
                                    <div className="flex justify-end gap-1">
                                      <TooltipProvider>
                                        {currentStatus !== 'descartadas' && (
                                          <>
                                            <ActionButton
                                              Icon={LogoAtrupe}
                                              variant="ghost"
                                              tooltip="Upgrade para Start"
                                              onClick={() => {
                                                setRowData(item)
                                                setIsUpgradeDialogOpen(true)
                                              }}
                                            />
                                            <ActionButton
                                              Icon={IconPencil}
                                              tooltip="Editar"
                                              onClick={() => {
                                                setRowData(item)
                                                setIsDialogOpen(true)
                                              }}
                                            />
                                          </>
                                        )}
                                        {currentStatus === 'inativas' && (
                                          <ActionButton
                                            Icon={IconSettings}
                                            tooltip="Alterar status"
                                            onClick={() => {
                                              setRowData(item)
                                              setIsChangeStatusDialogOpen(true)
                                            }}
                                          />
                                        )}
                                        <ActionButton
                                          Icon={IconHistory}
                                          tooltip="Histórico"
                                          onClick={() => {
                                            setRowData(item)
                                            setIsHistoryDialogOpen(true)
                                          }}
                                        />
                                        {/* {(currentStatus === 'descartadas' ||
                                      currentStatus === 'inativas') && ( */}
                                        <ActionButton
                                          Icon={IconTrash}
                                          tooltip="Excluir conta"
                                          onClick={() => {
                                            setRowData(item)
                                            setIsDeleteDialogOpen(true)
                                          }}
                                        />
                                        {/* )} */}
                                      </TooltipProvider>
                                    </div>
                                  </TableCell>
                                </TableRow>
                              )
                            })
                          : null}
                      </Fragment>
                    ))
                  )}
                </TableBody>
              </Table>
            </>
          ) : (
            <FilteredDataEmpty
              title="Resultado não encontrado"
              description={
                searchDescription ||
                'Sua busca não encontrou nenhum resultado. Tente novamente ou crie um novo item'
              }
              cta={undefined}
            />
          )}
        </FetchingRegion>
      </CardContent>
      {isLoading || hasData ? (
        <CardFooter>
          <TablePagination
            searchParams={searchParams}
            // lastPage={data?.lastPage}
            lastPage={data?.total ? Math.ceil(data.total / 10) : 1}
            isLoading={isLoading}
          />
        </CardFooter>
      ) : null}
      <UpgradeTrialAccountDialog
        open={isUpgradeDialogOpen}
        setOpen={setIsUpgradeDialogOpen}
        rowData={rowData}
      />
      <EditTrialAccountDialog
        open={isDialogOpen}
        setOpen={setIsDialogOpen}
        rowData={rowData}
      />
      <TrialAccountHistoryDialog
        open={isHistoryDialogOpen}
        setOpen={setIsHistoryDialogOpen}
        rowData={rowData}
      />
      <ChangeStatusDialog
        open={isChangeStatusDialogOpen}
        setOpen={setIsChangeStatusDialogOpen}
        rowData={rowData}
      />
      <DeleteAccountDialog
        open={isDeleteDialogOpen}
        setOpen={setIsDeleteDialogOpen}
        rowData={rowData}
      />
    </>
  )
}
