'use client'

import { HelpButton } from '@/components/common/HelpButton'
import { useMemo, useState } from 'react'

import { IconEye, IconEyeOff } from '@tabler/icons-react'

import { Heading } from '@/components/ui/typography'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ActionButton } from '@/components/common/ActionButton'
import { PermissionGate } from '@/components/common/PermissionGate'
import { FeatureGate } from '@/components/common/FeatureGate'
import { FEATURES } from '@/consts/features'
import { usePermissions } from '@/hooks/usePermissions'
import { useSession } from 'next-auth/react'

import {
  DashboardValuesProvider,
  useDashboardValues,
} from './DashboardValuesContext'

import { SetupCard } from '@/components/account-setup/SetupCard'
import { FollowUpToday } from './FollowUpToday'
import { FiscalOnboardingBanner } from './FiscalOnboardingBanner'
import { ProductionSectorsBanner } from './ProductionSectorsSetup'
import { DashboardPeriod, DashboardPeriodFilter } from './DashboardPeriodFilter'
import { DashboardTopClients } from './TopClients'
import {
  CommercialCards,
  OpenQuotations,
  SalesGoalCard,
  SellersGoalCard,
} from './Commercial'
import {
  CompanyFinanceCards,
  Debtors,
  ExpensesByNature,
  PayableCards,
  ReceivableCards,
  useDashboardFinance,
} from './FinanceCards'
import { FinanceWeek } from './FinanceWeek'
import { Deliveries, DeliveriesSummary } from './Deliveries'
import { Attention } from './Attention'
import { SuspiciousActions } from './SuspiciousActions'
import { Shortcuts } from './Shortcuts'
import { KpiGroupHeader } from './KpiCard'
import { RevenueExpenseChart } from './RevenueExpenseChart'
import { DashboardSectorSales, DashboardTopProducts } from './SalesRankings'
import { ApprovedRejectedChart } from '@/app/(app-sidebar)/relatorios/vendas/components/ApprovedRejectedChart'
import { QuotationsOriginChart } from '@/app/(app-sidebar)/relatorios/vendas/components/QuotationsOriginChart'
import { CashFlowChart } from '@/app/(app-sidebar)/relatorios/projecao-de-caixa/components/CashFlowChart'
import { DashboardSalesBySeller } from './SalesBySeller'
import { ReleaseNotesBell } from '@/components/common/ReleaseNotes/ReleaseNotesBell'
import { ReleaseAnnouncement } from '@/components/common/ReleaseNotes/ReleaseAnnouncement'

function formatDateToISO(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getDashboardDateRange(period: DashboardPeriod) {
  const today = new Date()
  today.setHours(12, 0, 0, 0)

  if (period === 'last_30_days') {
    const startDate = new Date(today)
    startDate.setDate(startDate.getDate() - 30)
    return { startDate, endDate: today }
  }

  if (period === 'next_30_days') {
    const endDate = new Date(today)
    endDate.setDate(endDate.getDate() + 30)
    return { startDate: today, endDate }
  }

  return {
    startDate: new Date(today.getFullYear(), today.getMonth(), 1),
    endDate: new Date(today.getFullYear(), today.getMonth() + 1, 0),
  }
}

function ToggleValuesButton() {
  const { showValues, canSeeValues, toggleValues } = useDashboardValues()

  // EC-24: sem a permissão "Valores" não há o que mostrar
  if (!canSeeValues) return null

  return (
    <TooltipProvider>
      <ActionButton
        tooltip={showValues ? 'Ocultar valores' : 'Mostrar valores'}
        size="iconMd"
        variant="neutralOutline"
        Icon={showValues ? IconEyeOff : IconEye}
        onClick={toggleValues}
      />
    </TooltipProvider>
  )
}

// O bloco do financeiro com totais: as duas fileiras de cartões, a projeção
// de caixa, os maiores devedores, receitas x despesas e a despesa por conta
function FinanceBlocks({
  filters,
  company,
}: {
  filters: { startDate: string; endDate: string }
  // No painel do administrador vai só a fileira resumida
  company: boolean
}) {
  const { data, isLoading } = useDashboardFinance(filters)
  const { formatValue } = useDashboardValues()
  const next30 = useMemo(() => {
    const today = new Date()
    today.setHours(12, 0, 0, 0)
    const end = new Date(today)
    end.setDate(end.getDate() + 30)
    return { startDate: formatDateToISO(today), endDate: formatDateToISO(end) }
  }, [])

  // A API ainda sem a rota: o painel segue sem os cartões, em vez de zeros
  const missing = !isLoading && !data

  if (company) {
    return missing ? null : (
      <section aria-label="Financeiro" className="space-y-4">
        <KpiGroupHeader title="Financeiro" />
        <CompanyFinanceCards data={data} isLoading={isLoading} />
      </section>
    )
  }

  return (
    <>
      {!missing && (
        <>
          <section aria-label="A receber" className="space-y-4">
            <KpiGroupHeader title="A receber" />
            <ReceivableCards data={data} isLoading={isLoading} />
          </section>
          <section aria-label="A pagar" className="space-y-4">
            <KpiGroupHeader title="A pagar" />
            <PayableCards data={data} isLoading={isLoading} />
          </section>
        </>
      )}
      <section aria-label="Caixa" className="space-y-4">
        <KpiGroupHeader title="Caixa" />
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div className="xl:col-span-2 [&>*]:h-full">
            <CashFlowChart searchParams={next30} formatMoney={formatValue} />
          </div>
          {!missing && <Debtors data={data} isLoading={isLoading} />}
        </div>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <RevenueExpenseChart />
          {!missing && <ExpensesByNature data={data} isLoading={isLoading} />}
        </div>
      </section>
    </>
  )
}

function DashboardContent() {
  const [period, setPeriod] = useState<DashboardPeriod>('current_month')
  const { hasPermission, hasAnyPermission } = usePermissions()
  const { data: session } = useSession()
  const isAdmin = !!session?.user?.isAdmin

  const filters = useMemo(() => {
    const { startDate, endDate } = getDashboardDateRange(period)
    return {
      startDate: formatDateToISO(startDate),
      endDate: formatDateToISO(endDate),
    }
  }, [period])

  // "Aprovadas x não aprovadas" compara os últimos quatro meses
  const lastMonths = useMemo(() => {
    const today = new Date()
    return {
      startDate: formatDateToISO(
        new Date(today.getFullYear(), today.getMonth() - 3, 1),
      ),
      endDate: formatDateToISO(
        new Date(today.getFullYear(), today.getMonth() + 1, 0),
      ),
    }
  }, [])

  // Cada bloco é de uma caixinha do grupo Dashboard (Maicol, 01/12/2026)
  const canFinance = hasPermission('dashboard:financial:view')
  const canTasks = hasPermission('dashboard:financial_tasks:view')
  const canSales = hasAnyPermission([
    'dashboard:sales:view',
    'dashboard:quotations:view',
  ])
  const canRankings = hasPermission('dashboard:rankings:view')
  const canProduction = hasPermission('dashboard:production:view')
  const canAttention = hasPermission('dashboard:attention:view')
  const canSeeOthers = hasPermission('sale:other_quotation:view')
  const canSeeDashboard =
    canFinance || canTasks || canSales || canRankings || canProduction

  // Quem vê o financeiro, o comercial e as entregas vê a empresa inteira:
  // o painel resume as três áreas numa tela só
  const company = canFinance && canSales && canProduction

  return (
    <div className="mt-1 w-full space-y-8">
      <FiscalOnboardingBanner />
      {/* A conta que entra no LITE diz os setores de produção (§4.16) */}
      <ProductionSectorsBanner />
      {/* "O que mudou" na primeira abertura depois de uma atualização */}
      <ReleaseAnnouncement />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Heading as="h1">Painel</Heading>
        <div className="flex items-center gap-2">
          {/* Sem bloco nenhum, não há o que filtrar por período */}
          {canSeeDashboard && (
            <DashboardPeriodFilter value={period} onChange={setPeriod} />
          )}
          <ToggleValuesButton />
          <HelpButton />
          <ReleaseNotesBell />
        </div>
      </div>

      {/* A configuração inicial, até a conta ficar pronta (31/12/2026) */}
      <SetupCard />

      {/* As ações a conferir: só do administrador (24/12/2026) */}
      {isAdmin && <SuspiciousActions />}

      {/* Sem nenhum bloco do painel marcado no cargo, a entrada são os
          atalhos das telas que a pessoa pode abrir, em vez de uma tela vazia
          (Maicol, 01/12/2026) */}
      {!canSeeDashboard && !canAttention && <Shortcuts />}

      {company ? (
        <>
          <FinanceBlocks filters={filters} company />
          <section aria-label="Comercial" className="space-y-4">
            <KpiGroupHeader title="Comercial" />
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
              <SalesGoalCard className="xl:col-span-2" />
              {canAttention && <Attention />}
            </div>
          </section>
          <section aria-label="Desempenho" className="space-y-4">
            <KpiGroupHeader title="Desempenho" />
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
              <RevenueExpenseChart />
              {canRankings && <DashboardSectorSales filters={filters} />}
              <DeliveriesSummary />
            </div>
          </section>
        </>
      ) : (
        <>
          {canSales && (
            <section aria-label="Comercial" className="space-y-4">
              <KpiGroupHeader title="Comercial" />
              <CommercialCards filters={filters} />
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
                <SalesGoalCard className="xl:col-span-2" />
                {canSeeOthers ? <SellersGoalCard /> : <OpenQuotations />}
              </div>
              {canSeeOthers && (
                <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                  <OpenQuotations />
                  {canAttention && <Attention />}
                </div>
              )}
            </section>
          )}

          {canFinance && <FinanceBlocks filters={filters} company={false} />}
          {canTasks && !canFinance && <FinanceWeek />}
          {canProduction && <Deliveries />}
          {canAttention && !canSales && <Attention />}
        </>
      )}

      {/* O acompanhamento comercial do dia (CRM-3) */}
      {/* O acompanhamento comercial é do LITE (CRM-7, 29/10/2026) */}
      <FeatureGate features={[FEATURES.SALES.SALES_FOLLOW_UP]}>
        <PermissionGate permissions={['sale:quotation:view']}>
          <FollowUpToday />
        </PermissionGate>
      </FeatureGate>

      {/* Os gráficos do relatório de vendas, resumidos */}
      {canRankings && !company && (
        <section aria-label="Desempenho" className="space-y-4">
          <KpiGroupHeader title="Desempenho" />
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <ApprovedRejectedChart searchParams={lastMonths} />
            <QuotationsOriginChart searchParams={filters} />
            <DashboardSalesBySeller filters={filters} />
          </div>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <DashboardTopClients filters={filters} />
            <DashboardTopProducts filters={filters} />
          </div>
        </section>
      )}
    </div>
  )
}

export function Dashboard() {
  return (
    <DashboardValuesProvider>
      <DashboardContent />
    </DashboardValuesProvider>
  )
}
