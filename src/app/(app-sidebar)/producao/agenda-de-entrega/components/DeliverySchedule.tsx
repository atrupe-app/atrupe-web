'use client'

// UI
import { useState } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { OccupancyMap } from '@/app/(app-sidebar)/producao/gerenciador/components/OccupancyMap'

// Components
import {
  ListDataTotalEmpty,
  ListDataStatusEmpty,
} from '@/components/common/TableEmptyState'
import { TabNavType, Topbar } from '@/components/common/Topbar'
import { TableFiltersHeader } from '@/components/common/TableHeader'
import { ListSkeleton } from '@/components/common/ListSkeleton'
import { DeliveryScheduleData } from './DeliveryScheduleTable/DeliveryScheduleData'
import { DeliveryScheduleFilter } from './DeliveryScheduleTable/DeliveryScheduleFilter'
import { DeliveryBoard } from './DeliveryBoard'
import { useRouter } from '@/hooks/useRouter'

// Types
import type { SearchParamsType } from '@/types/coreTypes'

// Actions
import { getDataOld } from '@/actions/_cruds'

// Third-party
import { useQuery } from '@tanstack/react-query'

// Icons
import { IconReportMoney } from '@tabler/icons-react'

// Hooks
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { usePermissions } from '@/hooks/usePermissions'
import { FEATURES } from '@/consts/features'

export function DeliverySchedule({ searchParams }: SearchParamsType) {
  const { canManageDeliverySchedule, hasFeature } = usePlanFeatures()
  // O mapa de ocupação (GP-50, ELITE): o vendedor vê para quando prometer;
  // quem vê a produção abre o setor pelo quadrado
  const { hasPermission } = usePermissions()
  const withOccupancy = hasFeature(FEATURES.PRODUCTION.PRODUCTION_MANAGER)
  const [showOccupancy, setShowOccupancy] = useState(false)
  // Lista ou quadro (kanban): a pessoa escolhe como ver a mesma agenda
  // (Maicol, 28/11/2026). A escolha fica no endereço, com os filtros
  const router = useRouter()
  const board = searchParams?.ver === 'quadro'
  const setView = (view: 'lista' | 'quadro') => {
    const params = new URLSearchParams(searchParams)
    if (view === 'quadro') params.set('ver', 'quadro')
    else params.delete('ver')
    params.delete('page')
    router.push(`?${params.toString()}`)
  }

  const { data, isLoading } = useQuery({
    staleTime: Infinity,
    queryKey: ['delivery-schedule-totals'],
    queryFn: () => getDataOld({ route: 'deliveryScheduleTotalsRoute' }),
  })

  const totals: { [key: string]: number } = {
    // Produção é tudo o que ainda não foi entregue: em produção e pronto
    // para entregar (Maicol, 26/12/2026)
    producao:
      data?.ACTIVE ?? (data?.IN_PRODUCTION ?? 0) + (data?.DELIVERING ?? 0),
    entrega: data?.DELIVERING,
    faturamento: data?.FINISHED,
    finalizados: data?.DONE,
    todos: data?.TOTAL,
  }

  const status = searchParams.status
  const statusEmpty = totals?.[status] === 0

  // Três situações, na ordem em que o trabalho acontece (Maicol,
  // 26/12/2026): Produção (até ser entregue, o pronto inclusive), A faturar
  // e Finalizados. O plano sem etapas de produção continua com "Entrega" no
  // lugar de "Produção"
  const tabs: TabNavType[] = [
    {
      value: '',
      tab: 'producao',
      label: 'Produção',
      count: totals?.producao,
    },
    {
      value: 'DELIVERING',
      tab: 'entrega',
      label: 'Entrega',
      count: totals?.entrega,
    },
    {
      value: 'FINISHED',
      tab: 'faturamento',
      // O serviço pronto que ainda não tem cobrança: a venda faturada na
      // aprovação vai direto a Finalizados (29/10/2026). "A faturar", como
      // "A receber" e "A pagar" no menu Financeiro
      label: 'A faturar',
      count: totals?.faturamento,
    },
    {
      value: 'DONE',
      tab: 'finalizados',
      label: 'Finalizados',
      count: totals?.finalizados,
    },
  ]

  // Filtrar abas baseado no plano. "A faturar" só com o faturar na entrega
  // (LITE em diante): no START a série fatura no pedido, e a aba ficava
  // sempre vazia (Maicol, 04/12/2026)
  const canBillOnDelivery = hasFeature(
    FEATURES.SALES.CAN_BILL_ON_DELIVERY_AND_CHECKOUT,
  )
  // "A faturar" some enquanto não há nada a faturar (Maicol, 26/12/2026)
  const filteredTabs = tabs.filter(
    (tab) =>
      (canManageDeliverySchedule()
        ? tab.tab !== 'entrega'
        : tab.tab !== 'producao') &&
      (tab.tab !== 'faturamento' ||
        (canBillOnDelivery &&
          ((totals.faturamento ?? 0) > 0 ||
            searchParams?.status === 'faturamento'))),
  )

  const statusLabel =
    tabs?.find((tab) => tab.tab === searchParams.status)?.label || ''

  // Determinar aba ativa - se a aba atual não existe nas filtradas, usar padrão baseado no plano
  const activeTab = (() => {
    const defaultTab = canManageDeliverySchedule() ? 'producao' : 'entrega'
    const currentTab = searchParams?.status || defaultTab
    const tabExists = filteredTabs.some((tab) => tab.tab === currentTab)
    if (tabExists) return currentTab
    return defaultTab
  })()

  return (
    <div className="space-y-5">
      <Topbar
        title="Agenda de entrega"
        tabs={filteredTabs}
        activeTab={activeTab}
        paramName="status"
        countsLoading={isLoading}
        // O botão da ocupação na linha do título, não numa faixa própria
        // (24/11/2026: mais espaço para a agenda)
        secondaryCta={
          <div className="flex flex-wrap items-center gap-2">
            {canManageDeliverySchedule() && (
              <Button
                type="button"
                variant="neutralOutline"
                size="sm"
                onClick={() => setView(board ? 'lista' : 'quadro')}
              >
                {board ? 'Ver em lista' : 'Ver em quadro'}
              </Button>
            )}
            {withOccupancy && (
              <Button
                type="button"
                variant="neutralOutline"
                size="sm"
                onClick={() => setShowOccupancy((value) => !value)}
              >
                {showOccupancy
                  ? 'Esconder a ocupação'
                  : 'Ver a ocupação dos setores'}
              </Button>
            )}
          </div>
        }
      />
      {withOccupancy && showOccupancy && (
        <OccupancyMap
          linkToSector={hasPermission('production:production:view')}
        />
      )}
      <div className="space-y-2">
        <Card>
          {isLoading ? (
            <ListSkeleton cols={4} filters={2} />
          ) : board && canManageDeliverySchedule() ? (
            <>
              <TableFiltersHeader searchParams={searchParams} compact>
                <DeliveryScheduleFilter searchParams={searchParams} />
              </TableFiltersHeader>
              <DeliveryBoard searchParams={searchParams} />
            </>
          ) : totals?.todos && totals?.todos > 0 ? (
            statusEmpty ? (
              <ListDataStatusEmpty
                title={`Nenhuma entrega para o status: ${statusLabel}`}
                icon={IconReportMoney}
              />
            ) : (
              <>
                <TableFiltersHeader searchParams={searchParams} compact>
                  <DeliveryScheduleFilter searchParams={searchParams} />
                </TableFiltersHeader>
                <DeliveryScheduleData searchParams={searchParams} tabs={tabs} />
              </>
            )
          ) : (
            <ListDataTotalEmpty
              icon={IconReportMoney}
              title="Nenhuma entrega agendada"
            />
          )}
        </Card>
      </div>
    </div>
  )
}
