'use client'

import {
  Fragment,
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
} from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { useRouter } from '@/hooks/useRouter'
import { toast } from 'sonner'

// UI
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Tooltip,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

// Components
import { TablePagination } from '@/components/common/TablePagination'
import { TableSkeletonRows } from '@/components/common/TableSkeleton'
import { TableFiltersHeader } from '@/components/common/TableHeader'
import { InvoiceFilter } from './InvoiceFilter'
import { ActionButton } from '@/components/common/ActionButton'
import { FeaturedIcon } from '@/components/ui/featured-icon'
import { RejectionReasonAction } from '@/components/common/fiscal/RejectionReasonAction'
import {
  resolveFiscalEnvironment,
  useFiscalEnvironmentConfig,
} from '@/components/common/fiscal/FiscalEnvironmentBadge'

// Icons
import {
  IconFileInvoice,
  IconBan,
  IconTrash,
  IconDotsVertical,
  IconFileCheck,
  IconDownload,
  IconRefresh,
  IconQrcode,
  IconPrinter,
  IconBuildingStore,
  IconTool,
  IconLayoutGrid,
  IconCircleCheck,
  IconAlertTriangle,
  IconRepeat,
  IconSend,
} from '@tabler/icons-react'
import { ICON_SIZE } from '@/components/ui/icon'

// Components (modal)
import { InvoiceTypeSelectModal } from './InvoiceTypeSelectModal'
import { NfeActionsDropdown } from '@/components/common/fiscal/NfeActionsDropdown'
import { NfseActionsDropdown } from '@/components/common/fiscal/NfseActionsDropdown'
import { HistoricalDocumentNotice } from '@/components/common/fiscal/HistoricalDocumentNotice'
import { useFiscalHistoryLock } from '@/hooks/queries/useFiscalHistoryLock'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { CancelNfeDialog } from '@/app/(app-sidebar)/configuracoes/nota-fiscal/gestao/components/CancelNfeDialog'

// Actions
import { getData, deleteItemNew, createItemNew } from '@/actions/_cruds'

// Libs
import { parseDateFromISO } from '@/lib/formatDate'

import type { SearchParamsType } from '@/types/coreTypes'

// Unified Interfaces
interface NfeItem {
  id: string
  numero: number
  serie: number
  status: string
  ambiente?: number
  chaveAcesso?: string | null
  danfeUrl?: string | null
  xmlAutorizado?: string | null
  dataEmissao?: string | null
  motivoRejeicao?: string | null
}

interface FiscalRecordWithRejection {
  id?: string
  numero?: number
  serie?: string | number
  status?: string
  ambiente?: number
  pdfUrl?: string | null
  motivoRejeicao?: string | null
  // Identificam a nota do CNPJ anterior a uma transferência de titularidade.
  createdAt?: string | null
  invoicyConfigId?: string | null
}

interface ConsolidatedOrderRef {
  id: string
  reference: string
  totalValue: number
}

interface UnifiedInvoiceItem {
  /**
   * NFSE_CONSOLIDADA representa UMA nota que cobre varias O.S.. Antes cada
   * ordem virava uma linha: so' a principal dizia "Emitida", as outras diziam
   * "Nao emitida" e o valor mostrado era o da ordem, nao o da nota.
   */
  type:
    | 'ORDER'
    | 'NFE_AVULSA'
    | 'NFSE_AVULSA'
    | 'NFSE_CONSOLIDADA'
    | 'NFCE_AVULSA'
    | 'RASCUNHO_AVULSO'
  /** Só em RASCUNHO_AVULSO: diz qual tela avulsa retomar. */
  docType?: 'NFE' | 'NFSE' | 'NFCE'
  consolidatedOrderCount?: number
  consolidatedOrders?: ConsolidatedOrderRef[]
  id: string
  createdAt: string
  status: string
  clientName: string
  reference: string
  totalValue: number
  finalidade?: number
  nfes: NfeItem[]
  nfses?: FiscalRecordWithRejection[]
  nfse?: FiscalRecordWithRejection
  nfce?: {
    id: string
    numero: number
    serie: number
    status: string
    ambiente?: number
    chaveAcesso?: string | null
    danfeUrl?: string | null
    xmlAutorizado?: string | null
    qrCodeUrl?: string | null
    urlConsulta?: string | null
    dataEmissao?: string | null
    motivoRejeicao?: string | null
    createdAt?: string | null
    invoicyConfigId?: string | null
  }
  originalData: {
    motivoRejeicao?: string | null
    quotation?: {
      client?: {
        id?: string
      }
    }
  }
}

interface OrderGroupFromBackend {
  date: string
  items: UnifiedInvoiceItem[]
}

interface Props extends SearchParamsType {}

/**
 * A consolidada carrega a mesma nota que a avulsa, em `item.nfse`. O que muda
 * e' a etiqueta e a lista de O.S. cobertas — status, rejeicao, ambiente e
 * acoes seguem iguais.
 */
const isNfseItem = (item: UnifiedInvoiceItem) =>
  item.type === 'NFSE_AVULSA' || item.type === 'NFSE_CONSOLIDADA'

// Helper para traduzir o status real do item unificado
const getInvoiceStatusProps = (item: UnifiedInvoiceItem) => {
  if (item.type === 'NFE_AVULSA') {
    if (item.status === 'AUTHORIZED')
      return { label: 'Emitida', variant: 'successLight' as const }
    if (item.status === 'CORRECTION_SENT')
      return { label: 'Corrigida', variant: 'successLight' as const }
    if (item.status === 'DRAFT')
      return { label: 'Em digitação', variant: 'blueLight' as const }
    if (item.status === 'REJECTED')
      return { label: 'Rejeitada', variant: 'errorLight' as const }
    if (item.status === 'CANCELLED')
      return { label: 'Cancelada', variant: 'errorLight' as const }
    return { label: item.status, variant: 'neutralLight' as const }
  }

  if (item.type === 'RASCUNHO_AVULSO') {
    return { label: 'Em digitação', variant: 'blueLight' as const }
  }

  if (isNfseItem(item)) {
    if (item.status === 'AUTHORIZED')
      return { label: 'Emitida', variant: 'successLight' as const }
    if (item.status === 'DRAFT')
      return { label: 'Em digitação', variant: 'blueLight' as const }
    if (item.status === 'REJECTED')
      return { label: 'Rejeitada', variant: 'errorLight' as const }
    if (item.status === 'CANCELLED')
      return { label: 'Cancelada', variant: 'errorLight' as const }
    return { label: item.status, variant: 'neutralLight' as const }
  }

  if (item.type === 'NFCE_AVULSA') {
    if (item.status === 'AUTHORIZED')
      return { label: 'Emitida', variant: 'successLight' as const }
    if (item.status === 'PROCESSING')
      return { label: 'Em processamento', variant: 'blueLight' as const }
    if (item.status === 'PENDING')
      return { label: 'Pendente', variant: 'warningLight' as const }
    if (item.status === 'REJECTED')
      return { label: 'Rejeitada', variant: 'errorLight' as const }
    if (item.status === 'CANCELLED')
      return { label: 'Cancelada', variant: 'errorLight' as const }
    if (item.status === 'CONTINGENCY')
      return {
        label: 'Contingência Off-line',
        variant: 'warningLight' as const,
      }
    if (item.status === 'UNKNOWN')
      return {
        label: 'Resultado desconhecido',
        variant: 'warningLight' as const,
      }
    return { label: item.status, variant: 'neutralLight' as const }
  }

  // Type ORDER
  const authorizedNfe = item.nfes?.find(
    (n) => n.status === 'AUTHORIZED' || n.status === 'CORRECTION_SENT',
  )
  if (authorizedNfe)
    return { label: 'Emitida', variant: 'successLight' as const }

  const authorizedNfse = item.nfses?.find((n) => n.status === 'AUTHORIZED')
  if (authorizedNfse)
    return { label: 'Emitida', variant: 'successLight' as const }

  const draftNfe = item.nfes?.find((n) => n.status === 'DRAFT')
  if (draftNfe) return { label: 'Em digitação', variant: 'blueLight' as const }

  const draftNfse = item.nfses?.find((n) =>
    ['DRAFT', 'PENDING', 'PROCESSING'].includes(n.status || ''),
  )
  if (draftNfse)
    return { label: 'Em processamento', variant: 'blueLight' as const }

  const rejectedNfe = item.nfes?.find((n) => n.status === 'REJECTED')
  if (rejectedNfe) {
    return {
      label: 'Rejeitada',
      variant: 'errorLight' as const,
    }
  }

  const rejectedNfse = item.nfses?.find((n) => n.status === 'REJECTED')
  if (rejectedNfse) {
    return {
      label: 'Rejeitada',
      variant: 'errorLight' as const,
    }
  }

  const s = item.status?.toUpperCase() || ''

  if (s === 'CANCELED')
    return { label: 'Cancelada', variant: 'errorLight' as const }
  if (s === 'IN_PRODUCTION' || s === 'DELIVERY' || s === 'COMPLETED') {
    return { label: 'Em produção', variant: 'warningLight' as const }
  }
  if (s === 'FINISHED' || s === 'PENDING') {
    return { label: 'Não emitida', variant: 'neutralLight' as const }
  }

  return {
    label: item.status || 'Não definida',
    variant: 'neutralLight' as const,
  }
}

const findRejectedNfe = (item: UnifiedInvoiceItem) =>
  item.nfes?.find((n) => n.status === 'REJECTED')

const findRejectedNfse = (item: UnifiedInvoiceItem) =>
  item.nfses?.find((n) => n.status === 'REJECTED')

const getRejectionReason = (item: UnifiedInvoiceItem) => {
  if (item.type === 'ORDER') {
    return (
      findRejectedNfe(item)?.motivoRejeicao ||
      findRejectedNfse(item)?.motivoRejeicao
    )
  }

  if (item.type === 'NFE_AVULSA') {
    return (
      findRejectedNfe(item)?.motivoRejeicao ||
      item.nfes?.[0]?.motivoRejeicao ||
      item.originalData?.motivoRejeicao
    )
  }

  if (isNfseItem(item)) {
    return item.nfse?.motivoRejeicao || item.originalData?.motivoRejeicao
  }

  if (item.type === 'NFCE_AVULSA') {
    return item.nfce?.motivoRejeicao || item.originalData?.motivoRejeicao
  }

  return item.originalData?.motivoRejeicao
}

const getReissueHref = (item: UnifiedInvoiceItem) => {
  const rejectedNfe =
    item.type === 'NFE_AVULSA' ? item.nfes?.[0] : findRejectedNfe(item)

  if (!rejectedNfe || rejectedNfe.status !== 'REJECTED') return undefined
  return `/nota-fiscal/emitir/avulsa/nfe?reissueOf=${rejectedNfe.id}`
}

const isRejectedInvoice = (item: UnifiedInvoiceItem) => {
  if (item.type === 'ORDER')
    return Boolean(findRejectedNfe(item) || findRejectedNfse(item))
  return item.status === 'REJECTED'
}

type ActiveFiscalEnvironment = {
  nfe: number
  nfse: number
  nfce: number
}

const getDocumentEnvironmentLabel = (ambiente?: number) =>
  ambiente === 1 ? 'Produção' : 'Homologação'

const getDocumentEnvironmentVariant = (ambiente?: number) =>
  ambiente === 1 ? ('successLight' as const) : ('warningLight' as const)

const isActiveEnvironmentDocument = (
  document: { ambiente?: number } | undefined | null,
  activeEnvironment: number,
) => (document?.ambiente ?? 2) === activeEnvironment

const findActiveNfe = (
  item: UnifiedInvoiceItem,
  activeEnvironment: ActiveFiscalEnvironment,
  statuses: string[],
) =>
  item.nfes?.find(
    (n) =>
      statuses.includes(n.status) &&
      isActiveEnvironmentDocument(n, activeEnvironment.nfe),
  )

const findActiveNfse = (
  item: UnifiedInvoiceItem,
  activeEnvironment: ActiveFiscalEnvironment,
  statuses: string[],
) =>
  item.nfses?.find(
    (n) =>
      statuses.includes(n.status || '') &&
      isActiveEnvironmentDocument(n, activeEnvironment.nfse),
  )

const getEnvironmentAwareStatusProps = (
  item: UnifiedInvoiceItem,
  activeEnvironment: ActiveFiscalEnvironment,
) => {
  if (item.type !== 'ORDER') return getInvoiceStatusProps(item)

  // O cancelamento da O.S. tem precedencia: sem isso, uma ordem cancelada com
  // documento em outro ambiente caia no ramo "Nao emitida" e parecia disponivel.
  if (item.status?.toUpperCase() === 'CANCELED') {
    return { label: 'Cancelada', variant: 'errorLight' as const }
  }

  if (
    findActiveNfe(item, activeEnvironment, ['AUTHORIZED', 'CORRECTION_SENT']) ||
    findActiveNfse(item, activeEnvironment, ['AUTHORIZED'])
  ) {
    return { label: 'Emitida', variant: 'successLight' as const }
  }

  if (findActiveNfe(item, activeEnvironment, ['DRAFT'])) {
    return { label: 'Em digitação', variant: 'blueLight' as const }
  }

  if (
    findActiveNfse(item, activeEnvironment, ['DRAFT', 'PENDING', 'PROCESSING'])
  ) {
    return { label: 'Em processamento', variant: 'blueLight' as const }
  }

  if (
    findActiveNfe(item, activeEnvironment, ['REJECTED']) ||
    findActiveNfse(item, activeEnvironment, ['REJECTED'])
  ) {
    return { label: 'Rejeitada', variant: 'errorLight' as const }
  }

  const hasOtherEnvironmentDocument =
    item.nfes?.some(
      (n) =>
        ['AUTHORIZED', 'CORRECTION_SENT', 'DRAFT'].includes(n.status) &&
        !isActiveEnvironmentDocument(n, activeEnvironment.nfe),
    ) ||
    item.nfses?.some(
      (n) =>
        ['AUTHORIZED', 'DRAFT', 'PENDING', 'PROCESSING'].includes(
          n.status || '',
        ) && !isActiveEnvironmentDocument(n, activeEnvironment.nfse),
    )

  if (hasOtherEnvironmentDocument) {
    return { label: 'Não emitida', variant: 'neutralLight' as const }
  }

  return getInvoiceStatusProps(item)
}

const canSelectForConsolidationInActiveEnvironment = (
  item: UnifiedInvoiceItem,
  activeEnvironment: ActiveFiscalEnvironment,
) => {
  if (item.type !== 'ORDER') return false
  const hasBlockingNfe = item.nfes?.some(
    (n) =>
      ['AUTHORIZED', 'DRAFT', 'CORRECTION_SENT'].includes(n.status) &&
      isActiveEnvironmentDocument(n, activeEnvironment.nfe),
  )
  const hasBlockingNfse = item.nfses?.some(
    (n) =>
      ['AUTHORIZED', 'DRAFT', 'PENDING', 'PROCESSING'].includes(
        n.status || '',
      ) && isActiveEnvironmentDocument(n, activeEnvironment.nfse),
  )
  if (hasBlockingNfe || hasBlockingNfse) return false
  return item.status?.toUpperCase() !== 'CANCELED'
}

const getEnvironmentAwareRejectionReason = (
  item: UnifiedInvoiceItem,
  activeEnvironment: ActiveFiscalEnvironment,
) => {
  if (item.type !== 'ORDER') return getRejectionReason(item)
  return (
    findActiveNfe(item, activeEnvironment, ['REJECTED'])?.motivoRejeicao ||
    findActiveNfse(item, activeEnvironment, ['REJECTED'])?.motivoRejeicao
  )
}

const getEnvironmentAwareReissueHref = (
  item: UnifiedInvoiceItem,
  activeEnvironment: ActiveFiscalEnvironment,
) => {
  if (item.type === 'NFE_AVULSA') return getReissueHref(item)
  const rejectedNfe = findActiveNfe(item, activeEnvironment, ['REJECTED'])
  return rejectedNfe
    ? `/nota-fiscal/emitir/avulsa/nfe?reissueOf=${rejectedNfe.id}`
    : undefined
}

const isRejectedInvoiceInActiveEnvironment = (
  item: UnifiedInvoiceItem,
  activeEnvironment: ActiveFiscalEnvironment,
) => {
  if (item.type !== 'ORDER') return isRejectedInvoice(item)
  return Boolean(
    findActiveNfe(item, activeEnvironment, ['REJECTED']) ||
      findActiveNfse(item, activeEnvironment, ['REJECTED']),
  )
}

/**
 * Ambientes distintos representados na linha, para a coluna "Ambiente".
 *
 * Uma nota avulsa tem um só. Um pedido pode ter documentos nos dois — por
 * exemplo, um teste em homologação e a emissão definitiva em produção — e
 * nesse caso mostra os dois chips. A listagem anexa todas as tentativas,
 * inclusive as rejeitadas, então o resultado é deduplicado: dez rejeições em
 * homologação continuam valendo um chip.
 */
const getItemEnvironments = (item: UnifiedInvoiceItem): number[] => {
  const documents: { ambiente?: number }[] = isNfseItem(item)
    ? item.nfse
      ? [item.nfse]
      : []
    : item.type === 'NFCE_AVULSA'
      ? item.nfce
        ? [item.nfce]
        : []
      : [...(item.nfes || []), ...(item.nfses || [])]

  // `ambiente` ausente é homologação, mesma leitura de isActiveEnvironmentDocument.
  const ambientes = new Set(documents.map((doc) => doc.ambiente ?? 2))
  return Array.from(ambientes).sort()
}

export function InvoiceResultsTable({ searchParams }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const urlSearchParams = useSearchParams()

  /**
   * A URL do navegador é a fonte de verdade dos filtros. O prop `searchParams`
   * vem do server component e pode chegar defasado nas trocas de aba, o que
   * fazia a lista continuar presa ao filtro anterior.
   */
  const activeParams = useMemo<Record<string, string>>(
    () =>
      urlSearchParams
        ? Object.fromEntries(urlSearchParams.entries())
        : ((searchParams ?? {}) as Record<string, string>),
    [urlSearchParams, searchParams],
  )

  const { data: fiscalConfig, isPending: isFiscalConfigPending } =
    useFiscalEnvironmentConfig()
  const configuredEnvironment = useMemo(
    () => ({
      nfe: resolveFiscalEnvironment(fiscalConfig, 'NFE') === 'PRODUCAO' ? 1 : 2,
      nfse:
        resolveFiscalEnvironment(fiscalConfig, 'NFSE') === 'PRODUCAO' ? 1 : 2,
      nfce:
        resolveFiscalEnvironment(fiscalConfig, 'NFCE') === 'PRODUCAO' ? 1 : 2,
    }),
    [fiscalConfig],
  )
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const latestRequestIdRef = useRef(0)
  const [orderGroups, setOrderGroups] = useState<OrderGroupFromBackend[]>([])
  const [totalPages, setTotalPages] = useState(1)
  const [modalOrderId, setModalOrderId] = useState<string | null>(null)
  const [cancelingDraftId, setCancelingDraftId] = useState<string | null>(null)
  const [selectedOrderIds, setSelectedOrderIds] = useState<Set<string>>(
    () => new Set(),
  )
  const [cancelNfce, setCancelNfce] = useState<{
    id: string
    numero: number
    serie: number
  } | null>(null)

  // Notas do CNPJ anterior a uma transferência de titularidade: só consulta.
  const { isHistorical, reason: historicalReason } = useFiscalHistoryLock()

  const currentPage = parseInt(activeParams.page || '1', 10)
  const currentSearch = activeParams.search
  const currentNfeStatus = activeParams.nfeStatus || 'TODOS'
  const recordType = activeParams.recordType
  const startDate = activeParams.startDate
  const endDate = activeParams.endDate
  const currentDocType = activeParams.docType || 'TODOS'

  /**
   * Ambiente do filtro. Enquanto o usuário não escolher explicitamente, a tela
   * abre no ambiente configurado do emissor — é o que ele usa no dia a dia.
   * Só cai em "todos" quando os três tipos de documento divergem entre si, caso
   * em que nenhum ambiente único representaria a listagem.
   */
  const defaultAmbiente = useMemo(() => {
    const { nfe, nfse, nfce } = configuredEnvironment
    return nfe === nfse && nfse === nfce ? String(nfe) : 'TODOS'
  }, [configuredEnvironment])

  const currentAmbiente = activeParams.ambiente || defaultAmbiente
  const ambienteFiltrado =
    currentAmbiente === '1' ? 1 : currentAmbiente === '2' ? 2 : undefined

  /**
   * Com um ambiente selecionado, os helpers de status precisam avaliar os
   * documentos contra ELE, e não contra o ambiente configurado. Sem isso,
   * filtrar homologação com o emissor em produção mostraria pedidos já
   * emitidos como "Não emitida".
   */
  const activeEnvironment = useMemo(
    () =>
      ambienteFiltrado
        ? {
            nfe: ambienteFiltrado,
            nfse: ambienteFiltrado,
            nfce: ambienteFiltrado,
          }
        : configuredEnvironment,
    [ambienteFiltrado, configuredEnvironment],
  )

  const fetchOrders = useCallback(async () => {
    // O ambiente padrão depende da config do emissor. Buscar antes dela chegar
    // traria a lista sem filtro e logo em seguida um refetch — a query tem
    // cache de 60s, então na prática isso resolve no mesmo tick.
    if (isFiscalConfigPending) return

    // Descarta respostas de requisições antigas: ao trocar de aba rapidamente a
    // resposta anterior podia chegar depois e sobrescrever a lista atual.
    const requestId = ++latestRequestIdRef.current
    setIsLoading(true)

    try {
      const filters: Record<string, string | undefined> = {
        page: currentPage.toString(),
        status: currentNfeStatus,
      }

      if (recordType) filters.recordType = recordType
      if (currentDocType && currentDocType !== 'TODOS')
        filters.docType = currentDocType
      if (ambienteFiltrado) filters.ambiente = String(ambienteFiltrado)
      if (currentSearch) filters.search = currentSearch
      if (startDate) filters.startDate = startDate
      if (endDate) filters.endDate = endDate

      const result = await getData({
        route: '/fiscal/nfe/unified',
        filters,
        perPage: '20',
      })

      if (requestId !== latestRequestIdRef.current) return

      if (result.success && result.data) {
        // Defensive check to ensure data is an array before setting it to state
        // This prevents "TypeError: n.map is not a function" crashes on render
        const rawData = result.data as unknown as Record<string, unknown>
        const dataArray = Array.isArray(rawData)
          ? rawData
          : Array.isArray(rawData?.data)
            ? rawData.data
            : []
        setOrderGroups(dataArray as OrderGroupFromBackend[])
        setTotalPages(result.lastPage || 1)
        setLoadError(null)
      } else {
        setOrderGroups([])
        setLoadError(
          result.message || 'Não foi possível carregar os documentos.',
        )
      }
    } catch (error) {
      if (requestId !== latestRequestIdRef.current) return
      console.error('Erro ao buscar notas/pedidos:', error)
      setOrderGroups([])
      setLoadError('Não foi possível carregar os documentos.')
    } finally {
      if (requestId === latestRequestIdRef.current) setIsLoading(false)
    }
  }, [
    currentPage,
    currentSearch,
    currentNfeStatus,
    recordType,
    currentDocType,
    ambienteFiltrado,
    isFiscalConfigPending,
    startDate,
    endDate,
  ])

  useEffect(() => {
    fetchOrders()
  }, [fetchOrders])

  useEffect(() => {
    setSelectedOrderIds(new Set())
  }, [
    currentPage,
    currentSearch,
    currentNfeStatus,
    currentDocType,
    ambienteFiltrado,
    startDate,
    endDate,
  ])

  const visibleOrders = useMemo(
    () => orderGroups.flatMap((group) => group.items),
    [orderGroups],
  )

  const selectableOrders = useMemo(
    () =>
      visibleOrders.filter((order) =>
        canSelectForConsolidationInActiveEnvironment(order, activeEnvironment),
      ),
    [activeEnvironment, visibleOrders],
  )

  const selectedOrders = useMemo(
    () => visibleOrders.filter((order) => selectedOrderIds.has(order.id)),
    [selectedOrderIds, visibleOrders],
  )

  const selectedTotal = selectedOrders.reduce(
    (sum, order) => sum + (order.totalValue || 0),
    0,
  )

  const allSelectableSelected =
    selectableOrders.length > 0 &&
    selectableOrders.every((order) => selectedOrderIds.has(order.id))
  const someSelectableSelected = selectableOrders.some((order) =>
    selectedOrderIds.has(order.id),
  )

  const toggleOrderSelection = (
    order: UnifiedInvoiceItem,
    checked: boolean,
  ) => {
    setSelectedOrderIds((current) => {
      const next = new Set(current)
      if (checked) {
        if (next.size > 0) {
          const firstSelectedId = Array.from(next)[0]
          const firstSelectedOrder = visibleOrders.find(
            (o) => o.id === firstSelectedId,
          )
          if (
            firstSelectedOrder &&
            firstSelectedOrder.originalData?.quotation?.client?.id !==
              order.originalData?.quotation?.client?.id
          ) {
            toast.error(
              'Você só pode selecionar OSs do mesmo cliente para consolidar',
            )
            return current
          }
        }
        next.add(order.id)
      } else {
        next.delete(order.id)
      }
      return next
    })
  }

  const toggleAllVisible = (checked: boolean) => {
    if (checked) {
      const clientIds = new Set(
        selectableOrders
          .map((o) => o.originalData?.quotation?.client?.id)
          .filter(Boolean),
      )
      if (clientIds.size > 1) {
        toast.error(
          'Os itens visíveis pertencem a clientes diferentes. Filtre por um único cliente na busca antes de selecionar todos.',
        )
        return
      }
    }

    setSelectedOrderIds((current) => {
      const next = new Set(current)
      selectableOrders.forEach((order) => {
        if (checked) {
          next.add(order.id)
        } else {
          next.delete(order.id)
        }
      })
      return next
    })
  }

  const handleConsolidate = () => {
    if (selectedOrders.length < 2) {
      toast.error('Selecione ao menos duas OSs para consolidar')
      return
    }

    router.push(
      `/nota-fiscal/emitir/consolidado?orders=${selectedOrders
        .map((order) => order.id)
        .join(',')}`,
    )
  }

  const handleConsolidateNfse = () => {
    if (selectedOrders.length < 2) {
      toast.error('Selecione ao menos duas OSs para consolidar')
      return
    }

    router.push(
      `/nota-fiscal/emitir-nfse/consolidado?orders=${selectedOrders
        .map((order) => order.id)
        .join(',')}`,
    )
  }

  // Cancela/exclui um rascunho de NF-e diretamente da listagem
  const handleCancelDraft = useCallback(
    async (draftId: string) => {
      setCancelingDraftId(draftId)
      try {
        const result = await deleteItemNew({
          route: `/fiscal/nfe/draft/${draftId}`,
        })
        if (!result.success) {
          toast.error('Não foi possível cancelar o rascunho')
          return
        }
        toast.success('Rascunho cancelado')
        fetchOrders()
      } catch {
        toast.error('Erro ao cancelar o rascunho')
      } finally {
        setCancelingDraftId(null)
      }
    },
    [fetchOrders],
  )

  // O backend manda a data do grupo como YYYY-MM-DD. `new Date('2026-08-07')`
  // parseia como meia-noite UTC e, renderizado em horário de Brasília, exibia
  // o dia anterior — toda emissão aparecia com a data de ontem.
  const formatDate = (dateStr: string) => {
    try {
      const date = parseDateFromISO(dateStr)
      return date.toLocaleDateString('pt-BR', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    } catch {
      return dateStr
    }
  }

  // Format currency
  const formatCurrency = (value?: number) => {
    if (!value) return 'R$ 0,00'
    return value.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    })
  }

  // Troca a aba de tipo de documento (NF-e / NFS-e / NFC-e) via query param.
  // O push usa o pathname completo: voltar para "Todos" zera a query string e
  // um `router.push('?')` seria resolvido como URL relativa pelo Next.
  const handleDocTypeChange = (value: string) => {
    const params = new URLSearchParams(activeParams)
    if (value === 'TODOS') {
      params.delete('docType')
    } else {
      params.set('docType', value)
    }
    params.delete('page')
    const query = params.toString()
    router.push(query ? `${pathname}?${query}` : pathname)
  }

  // O ambiente sempre vai explícito na URL, inclusive quando coincide com o
  // padrão: assim um link compartilhado mostra a mesma lista para quem abrir.
  const handleAmbienteChange = (value: string) => {
    const params = new URLSearchParams(activeParams)
    params.set('ambiente', value)
    params.delete('page')
    router.push(`${pathname}?${params.toString()}`)
  }

  const docTypeTabs = (
    <div className="flex flex-col gap-3 px-4 pt-3 lg:flex-row lg:items-center lg:justify-between">
      <Tabs
        value={currentDocType}
        onValueChange={handleDocTypeChange}
        intent="success"
      >
        <TabsList>
          <TabsTrigger
            value="TODOS"
            icon={<IconLayoutGrid aria-hidden size={ICON_SIZE.sm} />}
          >
            Todos
          </TabsTrigger>
          <TabsTrigger
            value="NFE"
            icon={<IconBuildingStore aria-hidden size={ICON_SIZE.sm} />}
          >
            NF-e
          </TabsTrigger>
          <TabsTrigger
            value="NFSE"
            icon={<IconTool aria-hidden size={ICON_SIZE.sm} />}
          >
            NFS-e
          </TabsTrigger>
          <TabsTrigger
            value="NFCE"
            icon={<IconFileInvoice aria-hidden size={ICON_SIZE.sm} />}
          >
            NFC-e
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <Tabs
        value={currentAmbiente}
        onValueChange={handleAmbienteChange}
        variant="pill"
        sizing="sm"
      >
        <TabsList aria-label="Filtrar por ambiente fiscal">
          <TabsTrigger value="TODOS">Todos</TabsTrigger>
          <TabsTrigger
            value="1"
            icon={<IconCircleCheck aria-hidden size={ICON_SIZE.sm} />}
          >
            Produção
          </TabsTrigger>
          <TabsTrigger
            value="2"
            icon={<IconAlertTriangle aria-hidden size={ICON_SIZE.sm} />}
          >
            Homologação
          </TabsTrigger>
        </TabsList>
      </Tabs>
    </div>
  )

  // Empty state. Carregando, segue para a tabela real com linhas de esqueleto
  // (cabeçalho e paginação no lugar), em vez de blocos soltos
  if (!isLoading && orderGroups.length === 0) {
    return (
      <Card className="h-full flex flex-col">
        <TableFiltersHeader searchParams={activeParams}>
          <InvoiceFilter searchParams={activeParams} />
        </TableFiltersHeader>
        {docTypeTabs}
        <CardContent className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-4">
            <FeaturedIcon
              Icon={loadError ? IconRefresh : IconFileInvoice}
              size="lg"
              tone={loadError ? 'error' : 'brand'}
            />
            <div className="space-y-1">
              <p className="font-semibold text-lg text-gray-900">
                {loadError
                  ? 'Não foi possível carregar os documentos'
                  : 'Nenhum registro encontrado'}
              </p>
              <p className="text-sm text-gray-500">
                {loadError ||
                  'Tente ajustar os filtros ou selecionar outro cliente'}
              </p>
            </div>
            {loadError && (
              <Button
                variant="neutralOutline"
                LeftIcon={IconRefresh}
                onClick={fetchOrders}
              >
                Tentar novamente
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <Card className="h-full flex flex-col">
        <TableFiltersHeader searchParams={activeParams}>
          <InvoiceFilter searchParams={activeParams} />
        </TableFiltersHeader>
        {docTypeTabs}

        <CardContent className="flex-1 overflow-auto p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50 border-y border-gray-100">
                <TableHead className="w-[40px] px-4">
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span className="inline-flex">
                          <Checkbox
                            id="select-all"
                            disabled={selectableOrders.length === 0}
                            checked={
                              allSelectableSelected
                                ? true
                                : someSelectableSelected
                                  ? 'indeterminate'
                                  : false
                            }
                            onCheckedChange={(checked) =>
                              toggleAllVisible(checked === true)
                            }
                          />
                        </span>
                      </TooltipTrigger>
                    </Tooltip>
                  </TooltipProvider>
                </TableHead>
                <TableHead>Tipo / Referência</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead className="hidden md:table-cell">Ambiente</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableSkeletonRows cols={7} rows={5} />
              ) : (
                orderGroups.map((group) => (
                  <Fragment key={group.date}>
                    <TableRow className="bg-gray-100">
                      <TableCell
                        colSpan={7}
                        className="text-gray font-medium text-xs py-3"
                      >
                        {formatDate(group.date)}
                      </TableCell>
                    </TableRow>
                    {group.items.map((item) => {
                      const statusProps = getEnvironmentAwareStatusProps(
                        item,
                        activeEnvironment,
                      )
                      const rejected = isRejectedInvoiceInActiveEnvironment(
                        item,
                        activeEnvironment,
                      )
                      const rejectionReason =
                        getEnvironmentAwareRejectionReason(
                          item,
                          activeEnvironment,
                        )
                      const reissueHref = getEnvironmentAwareReissueHref(
                        item,
                        activeEnvironment,
                      )
                      const itemEnvironments = getItemEnvironments(item)

                      return (
                        <TableRow key={item.id} className="hover:bg-gray-50">
                          <TableCell className="px-4">
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span className="inline-flex">
                                    <Checkbox
                                      id={`check-${item.id}`}
                                      disabled={
                                        !canSelectForConsolidationInActiveEnvironment(
                                          item,
                                          activeEnvironment,
                                        )
                                      }
                                      checked={selectedOrderIds.has(item.id)}
                                      onCheckedChange={(checked) =>
                                        toggleOrderSelection(
                                          item,
                                          checked === true,
                                        )
                                      }
                                    />
                                  </span>
                                </TooltipTrigger>
                              </Tooltip>
                            </TooltipProvider>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col gap-1">
                              {item.type === 'ORDER' ? (
                                <Badge variant="blueLight" className="w-fit">
                                  Pedido de Venda
                                </Badge>
                              ) : item.type === 'NFE_AVULSA' ? (
                                <Badge variant="purpleLight" className="w-fit">
                                  {item.finalidade === 2
                                    ? 'NF-e Complementar'
                                    : item.finalidade === 4
                                      ? 'NF-e de Devolução'
                                      : 'NF-e Avulsa'}
                                </Badge>
                              ) : item.type === 'RASCUNHO_AVULSO' ? (
                                <Badge variant="neutralLight" className="w-fit">
                                  Rascunho
                                </Badge>
                              ) : item.type === 'NFSE_CONSOLIDADA' ? (
                                <Badge variant="orangeLight" className="w-fit">
                                  NFS-e Consolidada
                                </Badge>
                              ) : item.type === 'NFSE_AVULSA' ? (
                                <Badge variant="orangeLight" className="w-fit">
                                  NFS-e Avulsa
                                </Badge>
                              ) : (
                                <Badge variant="successLight" className="w-fit">
                                  NFC-e Avulsa
                                </Badge>
                              )}
                              <p className="font-medium text-gray-800">
                                {item.reference}
                              </p>
                              {/* O ambiente saiu daqui para a coluna própria:
                                repetido em toda linha, poluía a referência. */}
                              {(() => {
                                if (item.type === 'NFSE_CONSOLIDADA') {
                                  const ordens = item.consolidatedOrders ?? []
                                  if (ordens.length === 0) return null
                                  // Quais O.S. entraram na nota. A linha ocupa o
                                  // lugar delas na lista; sem isto ninguem sabe
                                  // o que foi faturado nesta nota.
                                  const visiveis = ordens.slice(0, 4)
                                  const restantes =
                                    ordens.length - visiveis.length
                                  return (
                                    <span className="text-xs text-gray-500">
                                      {visiveis
                                        .map((o) => o.reference)
                                        .join(' · ')}
                                      {restantes > 0 ? ` · +${restantes}` : ''}
                                    </span>
                                  )
                                }

                                if (item.type === 'ORDER') {
                                  /**
                                   * Mesma ordem do selo de status, e pelos mesmos
                                   * helpers: a O.S. faturada por NFS-e aparecia
                                   * como "Emitida" sem número nenhum, porque só a
                                   * NF-e era considerada aqui. Quem olhava a lista
                                   * via o número do pedido e nada da nota.
                                   */
                                  const authorizedNfe = findActiveNfe(
                                    item,
                                    activeEnvironment,
                                    ['AUTHORIZED', 'CORRECTION_SENT'],
                                  )
                                  if (authorizedNfe) {
                                    return (
                                      <span className="text-xs text-success-700 font-medium">
                                        NF-e nº {authorizedNfe.numero} (Série{' '}
                                        {authorizedNfe.serie})
                                      </span>
                                    )
                                  }

                                  const authorizedNfse = findActiveNfse(
                                    item,
                                    activeEnvironment,
                                    ['AUTHORIZED'],
                                  )
                                  if (authorizedNfse?.numero) {
                                    return (
                                      <span className="text-xs text-success-700 font-medium">
                                        NFS-e nº {authorizedNfse.numero} (Série{' '}
                                        {authorizedNfse.serie})
                                      </span>
                                    )
                                  }

                                  const draftNfe = findActiveNfe(
                                    item,
                                    activeEnvironment,
                                    ['DRAFT'],
                                  )
                                  if (draftNfe) {
                                    return (
                                      <span className="text-xs text-blue-700 font-medium">
                                        Rascunho NF-e nº {draftNfe.numero}{' '}
                                        (Série {draftNfe.serie})
                                      </span>
                                    )
                                  }

                                  // Número só aparece depois de reservado: a NFS-e
                                  // ainda em digitação pode não ter um.
                                  const emAndamentoNfse = findActiveNfse(
                                    item,
                                    activeEnvironment,
                                    ['DRAFT', 'PENDING', 'PROCESSING'],
                                  )
                                  if (emAndamentoNfse?.numero) {
                                    return (
                                      <span className="text-xs text-blue-700 font-medium">
                                        NFS-e nº {emAndamentoNfse.numero} (Série{' '}
                                        {emAndamentoNfse.serie})
                                      </span>
                                    )
                                  }
                                }
                                return null
                              })()}
                              <span className="text-xs text-gray-500 font-mono hidden md:inline">
                                ID: {item.id.slice(0, 8)}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <p className="text-sm font-medium text-gray-700">
                              {item.clientName}
                            </p>
                          </TableCell>
                          <TableCell className="font-semibold text-success-600">
                            {formatCurrency(item.totalValue)}
                          </TableCell>
                          <TableCell className="hidden md:table-cell">
                            {itemEnvironments.length === 0 ? (
                              <span className="text-sm text-gray-400">—</span>
                            ) : (
                              <div className="flex flex-wrap gap-1">
                                {itemEnvironments.map((ambiente) => (
                                  <Badge
                                    key={ambiente}
                                    variant={getDocumentEnvironmentVariant(
                                      ambiente,
                                    )}
                                    className="w-fit"
                                  >
                                    {getDocumentEnvironmentLabel(ambiente)}
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Badge variant={statusProps.variant} status>
                                {statusProps.label}
                              </Badge>
                              {rejected && (
                                <RejectionReasonAction
                                  reason={rejectionReason}
                                  reissueHref={reissueHref}
                                />
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex justify-end gap-1">
                              <TooltipProvider>
                                {(() => {
                                  if (item.type === 'RASCUNHO_AVULSO') {
                                    // Retomar abre a mesma tela avulsa; o
                                    // draftId diz de onde continuar.
                                    const tela = {
                                      NFE: 'nfe',
                                      NFSE: 'nfse',
                                      NFCE: 'nfce',
                                    }[item.docType || 'NFE']
                                    return (
                                      <Button
                                        variant="neutralOutline"
                                        size="sm"
                                        onClick={() =>
                                          router.push(
                                            `/nota-fiscal/emitir/avulsa/${tela}?draftId=${item.id}`,
                                          )
                                        }
                                      >
                                        Continuar
                                      </Button>
                                    )
                                  }

                                  if (isNfseItem(item)) {
                                    const nfse = item.nfse

                                    // O dropdown cobre todos os status: quando a
                                    // nota não está autorizada ele mantém apenas
                                    // "Consultar status", que é o caminho para
                                    // destravar as que ficaram em processamento.
                                    // Antes, esses casos caíam num push para
                                    // /nota-fiscal/emitir-nfse/avulsa/<id>, rota
                                    // que nunca existiu — sempre 404.
                                    if (!nfse?.id) return null

                                    return (
                                      <NfseActionsDropdown
                                        nfse={{
                                          id: nfse.id,
                                          numero: nfse.numero ?? 0,
                                          serie: String(nfse.serie ?? ''),
                                          status: nfse.status ?? item.status,
                                          pdfUrl: nfse.pdfUrl,
                                          createdAt: nfse.createdAt,
                                          invoicyConfigId: nfse.invoicyConfigId,
                                        }}
                                        onRefetch={fetchOrders}
                                      />
                                    )
                                  }

                                  if (item.type === 'NFCE_AVULSA') {
                                    const nfce = item.nfce
                                    // Do CNPJ anterior a uma transferência:
                                    // ver e baixar, sem imprimir no nome novo,
                                    // consultar, reprocessar nem cancelar.
                                    const historical = isHistorical(nfce)
                                    const isAuthorized =
                                      nfce?.status === 'AUTHORIZED'
                                    const isContingency =
                                      nfce?.status === 'CONTINGENCY'
                                    const canReprocess =
                                      !historical &&
                                      (nfce?.status === 'UNKNOWN' ||
                                        nfce?.status === 'PROCESSING')

                                    const handleReprocess = async () => {
                                      if (!nfce?.id) return
                                      toast.loading('Reprocessando NFC-e...', {
                                        id: 'reprocess-nfce',
                                      })
                                      try {
                                        const result = await createItemNew({
                                          route: `/fiscal/nfce/${nfce.id}/reprocess`,
                                          data: {},
                                        })
                                        if (result.success) {
                                          toast.success('NFC-e reprocessada', {
                                            id: 'reprocess-nfce',
                                          })
                                        } else {
                                          toast.error(
                                            result.message ||
                                              'Erro ao reprocessar',
                                            { id: 'reprocess-nfce' },
                                          )
                                        }
                                        fetchOrders()
                                      } catch {
                                        toast.error(
                                          'Erro ao reprocessar NFC-e',
                                          {
                                            id: 'reprocess-nfce',
                                          },
                                        )
                                      }
                                    }

                                    const handleDownloadXml = () => {
                                      if (!nfce?.xmlAutorizado) {
                                        toast.error(
                                          'XML não disponível para download',
                                        )
                                        return
                                      }
                                      const blob = new Blob(
                                        [nfce.xmlAutorizado],
                                        { type: 'application/xml' },
                                      )
                                      const url =
                                        window.URL.createObjectURL(blob)
                                      const a = document.createElement('a')
                                      a.href = url
                                      a.download = `NFCe_${nfce.chaveAcesso || nfce.numero}.xml`
                                      document.body.appendChild(a)
                                      a.click()
                                      window.URL.revokeObjectURL(url)
                                      document.body.removeChild(a)
                                    }

                                    const handleConsultarStatus = async () => {
                                      toast.loading(
                                        'Consultando status SEFAZ...',
                                        { id: 'consult-nfce' },
                                      )
                                      try {
                                        const result = await getData({
                                          route: `/fiscal/nfce/${nfce?.id}/status`,
                                        })
                                        if (result.success) {
                                          toast.success('Consulta realizada', {
                                            id: 'consult-nfce',
                                          })
                                          fetchOrders()
                                        } else {
                                          toast.error(
                                            result.message ||
                                              'Erro ao consultar status',
                                            { id: 'consult-nfce' },
                                          )
                                        }
                                      } catch {
                                        toast.error(
                                          'Erro ao consultar status',
                                          {
                                            id: 'consult-nfce',
                                          },
                                        )
                                      }
                                    }

                                    return (
                                      <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                          <Button
                                            variant="ghost"
                                            size="iconSm"
                                            aria-label="Ações da NFC-e"
                                          >
                                            <IconDotsVertical
                                              aria-hidden
                                              size={ICON_SIZE.sm}
                                              className="text-gray-500"
                                            />
                                          </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent
                                          align="end"
                                          className="w-56"
                                        >
                                          <DropdownMenuLabel>
                                            NFC-e nº {nfce?.numero}/
                                            {nfce?.serie}
                                          </DropdownMenuLabel>
                                          <DropdownMenuSeparator />

                                          {nfce?.danfeUrl && (
                                            <DropdownMenuItem
                                              onClick={() =>
                                                window.open(
                                                  nfce.danfeUrl!,
                                                  '_blank',
                                                )
                                              }
                                            >
                                              <IconFileCheck
                                                aria-hidden
                                                size={ICON_SIZE.md}
                                                className="mr-2"
                                              />
                                              <span>Ver DANFE</span>
                                            </DropdownMenuItem>
                                          )}

                                          {(isAuthorized || isContingency) &&
                                            !historical &&
                                            nfce?.id && (
                                              <DropdownMenuItem
                                                onClick={() =>
                                                  window.open(
                                                    `/api/fiscal/nfce/${nfce.id}/thermal`,
                                                    '_blank',
                                                  )
                                                }
                                              >
                                                <IconPrinter
                                                  aria-hidden
                                                  size={ICON_SIZE.md}
                                                  className="mr-2"
                                                />
                                                <span>
                                                  Imprimir DANFE térmico
                                                </span>
                                              </DropdownMenuItem>
                                            )}

                                          {nfce?.qrCodeUrl && (
                                            <DropdownMenuItem
                                              onClick={() =>
                                                window.open(
                                                  nfce.qrCodeUrl!,
                                                  '_blank',
                                                )
                                              }
                                            >
                                              <IconQrcode
                                                aria-hidden
                                                size={ICON_SIZE.md}
                                                className="mr-2"
                                              />
                                              <span>Visualizar QR Code</span>
                                            </DropdownMenuItem>
                                          )}

                                          {nfce?.xmlAutorizado && (
                                            <DropdownMenuItem
                                              onClick={handleDownloadXml}
                                            >
                                              <IconDownload
                                                aria-hidden
                                                size={ICON_SIZE.md}
                                                className="mr-2"
                                              />
                                              <span>Baixar XML</span>
                                            </DropdownMenuItem>
                                          )}

                                          {historical && historicalReason && (
                                            <>
                                              <DropdownMenuSeparator />
                                              <HistoricalDocumentNotice
                                                reason={historicalReason}
                                              />
                                            </>
                                          )}

                                          {!historical &&
                                            (isAuthorized ||
                                              isContingency ||
                                              nfce?.status === 'REJECTED' ||
                                              nfce?.status === 'UNKNOWN') && (
                                              <>
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem
                                                  onClick={
                                                    handleConsultarStatus
                                                  }
                                                >
                                                  <IconRefresh
                                                    aria-hidden
                                                    size={ICON_SIZE.md}
                                                    className="mr-2"
                                                  />
                                                  <span>Consultar SEFAZ</span>
                                                </DropdownMenuItem>
                                              </>
                                            )}

                                          {canReprocess && (
                                            <>
                                              <DropdownMenuSeparator />
                                              <DropdownMenuItem
                                                onClick={handleReprocess}
                                              >
                                                <IconRepeat
                                                  aria-hidden
                                                  size={ICON_SIZE.md}
                                                  className="mr-2"
                                                />
                                                <span>Reprocessar NFC-e</span>
                                              </DropdownMenuItem>
                                            </>
                                          )}

                                          {isAuthorized && !historical && (
                                            <>
                                              <DropdownMenuSeparator />
                                              <DropdownMenuItem
                                                className="text-error-600 focus:bg-error-50 focus:text-error-600"
                                                onClick={() =>
                                                  setCancelNfce({
                                                    id: nfce.id,
                                                    numero: nfce.numero,
                                                    serie: nfce.serie,
                                                  })
                                                }
                                              >
                                                <IconBan
                                                  aria-hidden
                                                  size={ICON_SIZE.md}
                                                  className="mr-2"
                                                />
                                                <span>Cancelar NFC-e</span>
                                              </DropdownMenuItem>
                                            </>
                                          )}
                                        </DropdownMenuContent>
                                      </DropdownMenu>
                                    )
                                  }

                                  if (item.type === 'NFE_AVULSA') {
                                    const n = item.nfes?.[0]
                                    // Toda nota que ja' foi transmitida — inclusive
                                    // cancelada — e' um documento fechado e mostra
                                    // as acoes de consulta. So' rascunho continua
                                    // a emissao.
                                    if (n && n.status !== 'DRAFT') {
                                      return (
                                        <NfeActionsDropdown
                                          nfe={n}
                                          onRefetch={fetchOrders}
                                        />
                                      )
                                    }
                                    // Retomar rascunho de nota avulsa nunca
                                    // existiu: a pagina de emissao avulsa e'
                                    // estatica e nao carrega rascunho. O botao
                                    // "Continuar emissao" apontava para uma rota
                                    // inexistente e so' dava 404, entao aqui a
                                    // unica acao honesta e' descartar.
                                    return (
                                      <ActionButton
                                        Icon={IconTrash}
                                        tooltip="Excluir rascunho"
                                        variant="errorGhost"
                                        disabled={cancelingDraftId === item.id}
                                        onClick={() =>
                                          handleCancelDraft(item.id)
                                        }
                                      />
                                    )
                                  }

                                  // Type ORDER
                                  const authorizedNfe = findActiveNfe(
                                    item,
                                    activeEnvironment,
                                    ['AUTHORIZED', 'CORRECTION_SENT'],
                                  )
                                  const draftNfe = findActiveNfe(
                                    item,
                                    activeEnvironment,
                                    ['DRAFT'],
                                  )
                                  const authorizedNfse = findActiveNfse(
                                    item,
                                    activeEnvironment,
                                    ['AUTHORIZED'],
                                  )
                                  const isCancelingThis =
                                    cancelingDraftId === draftNfe?.id

                                  if (authorizedNfe) {
                                    return (
                                      <NfeActionsDropdown
                                        nfe={authorizedNfe}
                                        onRefetch={fetchOrders}
                                      />
                                    )
                                  }

                                  if (authorizedNfse?.id) {
                                    return (
                                      <NfseActionsDropdown
                                        nfse={{
                                          id: authorizedNfse.id,
                                          numero: authorizedNfse.numero ?? 0,
                                          serie: String(
                                            authorizedNfse.serie ?? '',
                                          ),
                                          status:
                                            authorizedNfse.status ??
                                            'AUTHORIZED',
                                          pdfUrl: authorizedNfse.pdfUrl,
                                          createdAt: authorizedNfse.createdAt,
                                          invoicyConfigId:
                                            authorizedNfse.invoicyConfigId,
                                        }}
                                        onRefetch={fetchOrders}
                                      />
                                    )
                                  }

                                  // Precede o rascunho: ordem cancelada nao volta
                                  // para a emissao, mas o rascunho orfao ainda
                                  // precisa poder ser excluido.
                                  if (
                                    item.status?.toUpperCase() === 'CANCELED'
                                  ) {
                                    return draftNfe ? (
                                      <ActionButton
                                        Icon={IconTrash}
                                        tooltip="Excluir rascunho (ordem cancelada)"
                                        variant="errorGhost"
                                        disabled={isCancelingThis}
                                        onClick={() =>
                                          handleCancelDraft(draftNfe.id)
                                        }
                                      />
                                    ) : (
                                      <ActionButton
                                        Icon={IconBan}
                                        tooltip="Ordem cancelada"
                                        disabled
                                      />
                                    )
                                  }

                                  if (draftNfe) {
                                    return (
                                      <>
                                        <ActionButton
                                          gesto="emitirNota"
                                          tooltip="Continuar emissão"
                                          onClick={() =>
                                            setModalOrderId(item.id)
                                          }
                                        />
                                        <ActionButton
                                          Icon={IconTrash}
                                          tooltip="Excluir rascunho"
                                          variant="errorGhost"
                                          disabled={isCancelingThis}
                                          onClick={() =>
                                            handleCancelDraft(draftNfe.id)
                                          }
                                        />
                                      </>
                                    )
                                  }

                                  return (
                                    <ActionButton
                                      gesto="emitirNota"
                                      tooltip="Emitir nota fiscal"
                                      onClick={() => setModalOrderId(item.id)}
                                    />
                                  )
                                })()}
                              </TooltipProvider>
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </Fragment>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>

        {selectedOrders.length >= 2 && (
          <div className="sticky bottom-0 z-10 border-t border-success-200 bg-white/95 backdrop-blur px-4 py-3 shadow-[0_-8px_24px_rgba(15,23,42,0.08)]">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-semibold text-gray-700">
                {selectedOrders.length} OS(s) selecionadas - Total:{' '}
                {formatCurrency(selectedTotal)}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="neutralOutline"
                  LeftIcon={IconSend}
                  onClick={handleConsolidateNfse}
                >
                  Consolidar em NFS-e
                </Button>
                <Button
                  variant="success"
                  LeftIcon={IconSend}
                  onClick={handleConsolidate}
                >
                  Consolidar em NF-e
                </Button>
              </div>
            </div>
          </div>
        )}

        <CardFooter className="border-t border-gray-100 p-4 mt-auto">
          <TablePagination
            searchParams={activeParams}
            lastPage={totalPages}
            activeVariant="success"
            isLoading={isLoading}
          />
        </CardFooter>

        <InvoiceTypeSelectModal
          open={!!modalOrderId}
          onOpenChange={(open) => {
            if (!open) setModalOrderId(null)
          }}
          orderId={modalOrderId ?? ''}
        />

        <CancelNfeDialog
          open={!!cancelNfce}
          onOpenChange={(open) => {
            if (!open) setCancelNfce(null)
          }}
          nfe={
            cancelNfce
              ? {
                  id: cancelNfce.id,
                  number: cancelNfce.numero,
                  series: String(cancelNfce.serie),
                }
              : null
          }
          docType="NFCE"
          onSuccess={fetchOrders}
        />
      </Card>
    </>
  )
}
