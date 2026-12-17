'use client'

// React
import { useState } from 'react'

// Next
import Image from 'next/image'
import Link from 'next/link'

// Components
import { TableSkeletonRows } from '@/components/common/TableSkeleton'
import { FetchingRegion } from '@/components/common/FetchingRegion'
import { TablePagination } from '@/components/common/TablePagination'
import { OrigemCell } from '@/app/(app-sidebar)/admin/components/OrigemDoCadastro'
import { UltimoAcessoCell } from '@/app/(app-sidebar)/admin/components/UltimoAcesso'
import { FilteredDataEmpty } from '@/components/common/TableEmptyState'
import { EditClientDialog } from '../EditClientDialog'
import { ChangeStatusDialog } from '../ChangeStatusDialog'
import { DeleteAccountDialog } from '../DeleteAccountDialog'
import { ModulesDialog } from '../ModulesDialog'
import { ChangePlanDialog } from '../ChangePlanDialog'
import { ManualPlanDialog } from '../ManualPlanDialog'
import { ClientHistoryDialog } from '../ClientHistoryDialog'
import { SyncAsaasDialog } from '../SyncAsaasDialog'
import { SyncAddressDialog } from '../SyncAddressDialog'
import { ResetPasswordDialog } from '../ResetPasswordDialog'
import { BetaDialog } from '../BetaDialog'
import { BetaTag } from '@/components/common/BetaTag'

// UI
import {
  Table,
  TableRow,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CardFooter, CardContent } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

// Types
import { SearchParamsType } from '@/types/coreTypes'
import type { TabNavType } from '@/components/common/Topbar'
import type { AccountItem } from '../types'

// Actions
import { getData } from '@/actions/_cruds'
import { fetchBetaCompanies } from '@/actions/betaChannel'

// Libs
import { cn, formatCurrencyToBrl, maskCpfCnpj } from '@/lib/utils'
import { formatToCalendarDate, formatToLocaleDateTime } from '@/lib/formatDate'
import {
  additionalUsersLabel,
  billingLabel,
  cycleLabel,
  isOverUserLimit,
  usersInUseLabel,
  valueSuffix,
} from '../billing'

// Third-party
import { useQuery, keepPreviousData } from '@tanstack/react-query'

// Icons
import {
  IconStack2,
  IconSettings,
  IconBuildingStore,
  IconKey,
  IconMapPin,
  IconArrowsExchange,
  IconGift,
  IconFlask,
} from '@tabler/icons-react'
import { Icon, ICON_SIZE, ICON_STROKE } from '@/components/ui/icon'
import { ICONE } from '@/consts/icones'

export type { AccountItem } from '../types'

interface Props extends SearchParamsType {
  tabs?: TabNavType[]
  searchDescription?: string
}

export const planVariants = {
  TRIAL: 'neutralLight',
  START: 'default',
  LITE: 'neutral',
  PRO: 'orange',
  ELITE: 'purple',
  FULL: 'blue',
} as const

export function Data({ searchParams, searchDescription }: Props) {
  const [rowData, setRowData] = useState<AccountItem | null>(null)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isChangeStatusDialogOpen, setIsChangeStatusDialogOpen] =
    useState(false)
  const [isModulesDialogOpen, setIsModulesDialogOpen] = useState(false)
  const [isChangePlanDialogOpen, setIsChangePlanDialogOpen] = useState(false)
  const [isManualPlanDialogOpen, setIsManualPlanDialogOpen] = useState(false)
  const [isHistoryDialogOpen, setIsHistoryDialogOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isSyncDialogOpen, setIsSyncDialogOpen] = useState(false)
  const [isSyncAddressDialogOpen, setIsSyncAddressDialogOpen] = useState(false)
  const [isResetPasswordDialogOpen, setIsResetPasswordDialogOpen] =
    useState(false)
  const [isBetaDialogOpen, setIsBetaDialogOpen] = useState(false)
  // O sentido fica guardado ao abrir: a lista relida depois de salvar não
  // troca o texto do diálogo enquanto ele fecha.
  const [betaTurningOn, setBetaTurningOn] = useState(true)

  // Lista corrida: o agrupamento por data desfazia a ordenação escolhida.
  const filters = { ...searchParams, groupBy: 'none' }
  const currentStatus = searchParams.status

  const { data, isLoading, isPlaceholderData } = useQuery({
    staleTime: Infinity,
    // Filtro, busca e página mantêm a lista anterior até a nova chegar
    placeholderData: keepPreviousData,
    queryKey: ['active-clients-list', searchParams],
    queryFn: () => getData({ route: '/subscriptions/active-clients', filters }),
  })

  const accounts: AccountItem[] = data?.data || []
  const hasData = accounts.length

  // As empresas no beta (plano de 02/12/2026): a etiqueta sobre o logo e o
  // item do menu. Sem a lista, o item fica desligado.
  const { data: betaData } = useQuery({
    queryKey: ['beta-channel', 'list'],
    queryFn: () => fetchBetaCompanies(),
  })
  const beta = betaData?.success ? betaData.data : null
  const betaSince = new Map(
    (beta?.companies ?? []).map((entry) => [entry.companyId, entry.since]),
  )

  const openBetaDialog = (item: AccountItem) => () => {
    setRowData(item)
    setBetaTurningOn(!betaSince.has(item.id))
    setIsBetaDialogOpen(true)
  }

  // Abre o diálogo da ação escolhida no menu com a conta da linha.
  const openWith =
    (item: AccountItem, setOpen: (value: boolean) => void) => () => {
      setRowData(item)
      setOpen(true)
    }

  return (
    <>
      <CardContent>
        <FetchingRegion isFetching={isPlaceholderData}>
          {isLoading || hasData ? (
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead>Conta</TableHead>
                  <TableHead>Titular</TableHead>
                  <TableHead>Origem</TableHead>
                  <TableHead>Último acesso</TableHead>
                  <TableHead>Plano</TableHead>
                  <TableHead>Módulos</TableHead>
                  <TableHead>Usuários</TableHead>
                  <TableHead>Valor</TableHead>
                  <TableHead>Vencimento</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableSkeletonRows cols={10} />
                ) : (
                  accounts.map((item) => (
                    <TableRow key={item.id}>
                      {/* Conta */}
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {/* A etiqueta fica fora da caixa do logo, que corta o que passa da borda */}
                          <div className="relative flex-shrink-0">
                            <div className="relative w-12 h-12 rounded-md overflow-hidden bg-gray-100">
                              {item.avatar ? (
                                <Image
                                  src={item.avatar}
                                  alt={item.companyName || 'Avatar'}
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
                            {betaSince.has(item.id) ? (
                              <BetaTag
                                title={`No beta desde ${formatToLocaleDateTime(betaSince.get(item.id) ?? '')}`}
                              />
                            ) : null}
                          </div>
                          <div>
                            <Link
                              href={`/admin/clientes/gerenciar-contas/${item.id}`}
                              className="font-medium text-sm text-gray-900 hover:underline"
                              title="Ver detalhes da conta"
                            >
                              {item.companyName}
                            </Link>
                            <p className="text-xs text-gray-600">
                              {`${item.code} - ${maskCpfCnpj(item.document)}`}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      {/* Titular */}
                      <TableCell>
                        <div className="text-sm">
                          <p className="text-gray-700">
                            {item.owner?.name || item.userName || '-'}
                          </p>
                          <p className="text-gray-600">
                            {item.owner?.email || item.email}
                          </p>
                          <p className="text-gray-600">
                            {item.owner?.phone || item.phone}
                          </p>
                        </div>
                      </TableCell>
                      {/* Origem */}
                      <TableCell>
                        <OrigemCell origem={item.origin} />
                      </TableCell>
                      {/* Último acesso da empresa */}
                      <TableCell>
                        <UltimoAcessoCell
                          em={item.lastAccessAt}
                          conhecido={item.lastAccessKnown}
                        />
                      </TableCell>
                      {/* Plano */}
                      <TableCell>
                        <Badge
                          variant={
                            planVariants[item.planType] ?? 'neutralLight'
                          }
                          className="text-xs font-medium capitalize"
                        >
                          {item.planType.toLowerCase()}
                        </Badge>
                        <p className="mt-1 text-xs text-gray-600">
                          {cycleLabel(item.cycle)}
                        </p>
                      </TableCell>
                      {/* Módulos */}
                      <TableCell>
                        {item.modules.length ? (
                          <div className="flex flex-wrap gap-1">
                            {item.modules.map((module) => (
                              <Badge
                                key={module.key}
                                variant="blueLight"
                                className="text-xs font-medium"
                              >
                                {module.name}
                              </Badge>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-gray-400">-</p>
                        )}
                      </TableCell>
                      {/* Usuários */}
                      <TableCell>
                        <p
                          className={cn(
                            'text-sm whitespace-nowrap',
                            isOverUserLimit(item.users)
                              ? 'font-medium text-error-700'
                              : 'text-gray-700',
                          )}
                        >
                          {usersInUseLabel(item.users)}
                        </p>
                        {item.users.additional > 0 ? (
                          <p className="text-xs text-gray-600">
                            {additionalUsersLabel(item.users.additional)}
                          </p>
                        ) : null}
                      </TableCell>
                      {/* Valor */}
                      <TableCell>
                        <p className="text-sm text-gray-700 whitespace-nowrap">
                          {formatCurrencyToBrl(item.valueCents)}
                          <span className="text-xs text-gray-500">
                            {valueSuffix(item.cycle)}
                          </span>
                        </p>
                        <p
                          className={cn(
                            'text-xs',
                            item.billingMode === 'MANUAL'
                              ? 'font-medium text-warning-700'
                              : 'text-gray-600',
                          )}
                        >
                          {billingLabel(item)}
                        </p>
                      </TableCell>
                      {/* Vencimento */}
                      <TableCell>
                        <p className="text-sm text-gray-700 whitespace-nowrap">
                          {item.nextChargeDate
                            ? formatToCalendarDate(item.nextChargeDate)
                            : '-'}
                        </p>
                        {item.hasOverdueCharge ? (
                          <Badge variant="errorLight" className="mt-1 text-xs">
                            Cobrança vencida
                          </Badge>
                        ) : null}
                      </TableCell>
                      {/* Ações: num menu, para a linha não carregar dez ícones */}
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="iconSm"
                              aria-label={`Ações da conta ${item.companyName}`}
                            >
                              <Icon
                                icon={ICONE.menuDeLinha}
                                size="sm"
                                className="text-gray-500"
                              />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-60">
                            <DropdownMenuItem asChild>
                              <Link
                                href={`/admin/clientes/gerenciar-contas/${item.id}`}
                              >
                                <Icon icon={ICONE.ver} size="md" />
                                <span>Ver detalhes</span>
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={openWith(item, setIsEditDialogOpen)}
                            >
                              <Icon icon={ICONE.editar} size="md" />
                              <span>Editar</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={openWith(
                                item,
                                setIsChangeStatusDialogOpen,
                              )}
                            >
                              <Icon icon={IconSettings} size="md" />
                              <span>Configurações</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={openWith(item, setIsModulesDialogOpen)}
                            >
                              <Icon icon={IconStack2} size="md" />
                              <span>Recursos da conta</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={openWith(
                                item,
                                setIsChangePlanDialogOpen,
                              )}
                            >
                              <Icon icon={IconArrowsExchange} size="md" />
                              <span>Trocar plano</span>
                            </DropdownMenuItem>
                            {/* Plano manual para qualquer conta (PO, 14/10/2026):
                                o servidor recusa a do anual parcelado com
                                parcela a receber */}
                            <DropdownMenuItem
                              onClick={openWith(
                                item,
                                setIsManualPlanDialogOpen,
                              )}
                            >
                              <Icon icon={IconGift} size="md" />
                              <span>Plano manual, sem cobrança</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              disabled={
                                !beta ||
                                (!betaSince.has(item.id) && !beta.betaOpen)
                              }
                              onClick={openBetaDialog(item)}
                            >
                              <Icon icon={IconFlask} size="md" />
                              <span>
                                {betaSince.has(item.id)
                                  ? 'Desligar o beta'
                                  : 'Ligar o beta'}
                              </span>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={openWith(item, setIsSyncDialogOpen)}
                            >
                              <Icon icon={ICONE.consultarStatus} size="md" />
                              <span>Verificar Asaas</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={openWith(
                                item,
                                setIsSyncAddressDialogOpen,
                              )}
                            >
                              <Icon icon={IconMapPin} size="md" />
                              <span>Endereço Asaas</span>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              disabled={!item.userId}
                              onClick={openWith(
                                item,
                                setIsResetPasswordDialogOpen,
                              )}
                            >
                              <Icon icon={IconKey} size="md" />
                              <span>Redefinir senha</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={openWith(item, setIsHistoryDialogOpen)}
                            >
                              <Icon icon={ICONE.historico} size="md" />
                              <span>Histórico</span>
                            </DropdownMenuItem>
                            {currentStatus !== 'ativas' && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  className="text-error-600 focus:bg-error-50 focus:text-error-600"
                                  onClick={openWith(
                                    item,
                                    setIsDeleteDialogOpen,
                                  )}
                                >
                                  <Icon icon={ICONE.excluir} size="md" />
                                  <span>Excluir conta</span>
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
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
            lastPage={data?.lastPage || 1}
            isLoading={isLoading}
          />
        </CardFooter>
      ) : null}

      <EditClientDialog
        open={isEditDialogOpen}
        setOpen={setIsEditDialogOpen}
        rowData={rowData}
      />

      <ChangeStatusDialog
        open={isChangeStatusDialogOpen}
        setOpen={setIsChangeStatusDialogOpen}
        rowData={rowData}
      />

      <ModulesDialog
        open={isModulesDialogOpen}
        setOpen={setIsModulesDialogOpen}
        rowData={rowData}
      />

      <ChangePlanDialog
        open={isChangePlanDialogOpen}
        setOpen={setIsChangePlanDialogOpen}
        rowData={rowData}
      />

      <ManualPlanDialog
        open={isManualPlanDialogOpen}
        setOpen={setIsManualPlanDialogOpen}
        rowData={rowData}
      />

      <ClientHistoryDialog
        open={isHistoryDialogOpen}
        setOpen={setIsHistoryDialogOpen}
        rowData={rowData}
      />

      <DeleteAccountDialog
        open={isDeleteDialogOpen}
        setOpen={setIsDeleteDialogOpen}
        rowData={rowData}
      />

      <SyncAsaasDialog
        open={isSyncDialogOpen}
        setOpen={setIsSyncDialogOpen}
        rowData={rowData}
      />

      <SyncAddressDialog
        open={isSyncAddressDialogOpen}
        setOpen={setIsSyncAddressDialogOpen}
        rowData={rowData}
      />

      <ResetPasswordDialog
        open={isResetPasswordDialogOpen}
        setOpen={setIsResetPasswordDialogOpen}
        rowData={rowData}
      />

      <BetaDialog
        open={isBetaDialogOpen}
        setOpen={setIsBetaDialogOpen}
        companyId={rowData?.id ?? null}
        companyName={rowData?.companyName}
        turningOn={betaTurningOn}
      />
    </>
  )
}
