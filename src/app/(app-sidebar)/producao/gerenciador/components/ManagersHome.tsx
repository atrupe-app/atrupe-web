'use client'

// A entrada do gerenciador de produção (GP-45, 29/10/2026): um cartão por
// setor, como o legado abre, com a contagem de tarefas abertas e os alertas;
// cada cartão leva à tela do setor. Abaixo, as visões gerais, de todos os
// setores: a Agenda viva e os Veículos, que pedem o tempo (production_manager,
// ELITE); o PRO, com a tela por setor (sector_board), vê só os cartões.

// React / Next
import { HelpButton } from '@/components/common/HelpButton'
import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useRouter } from '@/hooks/useRouter'

// UI
import { Skeleton } from '@/components/ui/skeleton'
import { TooltipProvider } from '@/components/ui/tooltip'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent } from '@/components/ui/card'

// Components
import { ReleaseNotesBell } from '@/components/common/ReleaseNotes/ReleaseNotesBell'
import { ManagerStrip } from '@/components/common/ManagerStrip'
import { TaskDetailDialog } from './TaskDetailDialog'
import { AgendaView, VehiclesView, ProductionFilters } from './GeneralViews'
import { PersonAgenda } from './PersonAgenda'
import { OccupancyMap } from './OccupancyMap'
import {
  agendaRange,
  taskMatches,
  AgendaSkeleton,
  useProductionRefresh,
  type Period,
} from './shared'

// Actions
import {
  getAgenda,
  getViewer,
  getManagerSummary,
} from '@/actions/production-manager'

// Hooks / Consts
import { usePermissions } from '@/hooks/usePermissions'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { updateFilterParam } from '@/lib/filter-utils'
import { FEATURES } from '@/consts/features'
import { timeModeObj, PRODUCTION_MANAGE } from '@/consts/productionManager'

// Third-party
import { useQuery } from '@tanstack/react-query'

// Utils

// Icons

type View = 'agenda' | 'veiculos' | 'pessoas' | 'ocupacao'

export function ManagersHome() {
  const router = useRouter()
  const params = useSearchParams()
  const { hasPermission } = usePermissions()
  const { hasFeature } = usePlanFeatures()
  const refresh = useProductionRefresh()
  const withTime = hasFeature(FEATURES.PRODUCTION.PRODUCTION_MANAGER)

  const [taskId, setTaskId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [period, setPeriod] = useState<Period>('todas')
  const view = (params.get('visao') as View) || 'agenda'
  const isManager = hasPermission(PRODUCTION_MANAGE[0])

  const { data: viewerRes } = useQuery({
    queryKey: ['production-viewer'],
    queryFn: () => getViewer(),
    staleTime: 60_000,
  })
  const viewer = viewerRes?.data || {
    collaboratorId: null,
    name: null,
    manager: isManager,
  }

  const { data: summaryRes, isLoading: loadingSummary } = useQuery({
    queryKey: ['production-summary'],
    queryFn: () => getManagerSummary(),
  })
  const summary = summaryRes?.data || []

  // A agenda do colaborador mostra sempre os próximos 7 dias. As listas
  // mostram só os blocos de agenda dentro do período pedido (GP-52)
  const range = agendaRange(view === 'pessoas' ? 'semana' : period)
  const { data: agendaRes, isLoading: loadingAgenda } = useQuery({
    queryKey: ['production-agenda', view === 'pessoas' ? 'semana' : period],
    queryFn: () => getAgenda(range),
    enabled: withTime,
  })
  const agenda = agendaRes?.data

  const filter = { search, person: 'todos', period }
  const allTasks = [
    ...(agenda?.scheduled || []),
    ...(agenda?.unscheduled || []),
  ]
  const task = allTasks.find((item) => item.id === taskId) || null

  const viewTabs = (
    <Tabs
      value={view}
      variant="pill"
      onValueChange={(value) =>
        updateFilterParam('visao', value, { router, params })
      }
    >
      <TabsList>
        <TabsTrigger value="agenda">Agenda</TabsTrigger>
        <TabsTrigger value="veiculos">Veículos</TabsTrigger>
        <TabsTrigger value="pessoas">Agenda do colaborador</TabsTrigger>
        {/* Para quando dá para agendar (GP-50) */}
        <TabsTrigger value="ocupacao">Ocupação</TabsTrigger>
      </TabsList>
    </Tabs>
  )

  return (
    <TooltipProvider>
      <div className="space-y-5">
        {/* Sem o título em cima, como em todas as telas do gerenciador
            (Maicol, 27/12/2026): a faixa sobe e sobra espaço para a agenda */}
        <h1 className="sr-only">Gerenciador de produção</h1>
        {!viewer.manager && (
          <p className="text-xs text-gray">
            {viewer.name
              ? `Olá, ${viewer.name}: os setores em que você trabalha`
              : 'Seu usuário não está ligado a um colaborador da produção'}
          </p>
        )}

        {/* Um cartão por setor, com o que está aberto nele */}
        {loadingSummary ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }, (_, index) => (
              <Skeleton key={index} className="h-[48px] rounded-xl" />
            ))}
          </div>
        ) : summary.length ? (
          // A mesma faixa de Produção › Setores (26/12/2026)
          <div className="flex items-start gap-3">
            <ManagerStrip
              items={summary.map((manager) => ({
                id: manager.id,
                href: `/producao/gerenciador/${manager.id}`,
                name: manager.name,
                sector: manager.sector,
                open: manager.open,
                alerts: manager.alerts,
                hint: withTime
                  ? (timeModeObj[manager.timeMode]?.text ?? manager.timeMode)
                  : undefined,
              }))}
            />
            <HelpButton />
            <ReleaseNotesBell />
          </div>
        ) : (
          <Card>
            <CardContent className="p-6 text-sm text-gray">
              Nenhum gerenciador configurado. Crie um por setor em Configurações
              › Produção.
            </CardContent>
          </Card>
        )}

        {/* As visões de todos os setores, com o tempo (ELITE) */}
        {withTime && (
          <>
            {/* As abas e os filtros numa linha só (24/11/2026: mais espaço
                para a agenda) */}
            {view !== 'pessoas' && view !== 'ocupacao' ? (
              <ProductionFilters
                search={search}
                onSearch={setSearch}
                period={period}
                onPeriod={setPeriod}
                before={viewTabs}
              />
            ) : (
              viewTabs
            )}

            {view === 'ocupacao' ? (
              <OccupancyMap />
            ) : loadingAgenda || !agenda ? (
              <AgendaSkeleton />
            ) : view === 'pessoas' ? (
              <PersonAgenda
                scheduled={agenda.scheduled}
                me={viewer.collaboratorId}
                onOpen={setTaskId}
              />
            ) : view === 'agenda' ? (
              <AgendaView
                scheduled={agenda.scheduled.filter((item) =>
                  taskMatches(item, filter),
                )}
                unscheduled={agenda.unscheduled.filter((item) =>
                  taskMatches(item, filter),
                )}
                from={range.from}
                to={range.to}
                onOpen={setTaskId}
              />
            ) : (
              <VehiclesView
                vehicles={agenda.vehicles}
                scheduled={agenda.scheduled.filter((item) =>
                  taskMatches(item, filter),
                )}
                from={range.from}
                to={range.to}
                onOpen={setTaskId}
              />
            )}
          </>
        )}
      </div>

      <TaskDetailDialog
        task={task}
        collaborators={[]}
        vehicles={agenda?.vehicles || []}
        viewerCollaboratorId={viewer.collaboratorId}
        timeless={!withTime}
        onOpenChange={() => setTaskId(null)}
        onChanged={refresh}
      />
    </TooltipProvider>
  )
}
