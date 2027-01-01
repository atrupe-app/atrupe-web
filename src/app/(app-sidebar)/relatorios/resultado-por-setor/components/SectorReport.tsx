'use client'

// Components
import { PermissionGate } from '@/components/common/PermissionGate'
import { Topbar } from '@/components/common/Topbar'
import { FiltersBar } from './FiltersBar'
import { SectorCardsGrid } from './SectorCardsGrid'
import { SectorBreakEvenTable } from './SectorBreakEvenTable'
import { FeatureGate } from '@/components/common/FeatureGate'
import { FEATURES } from '@/consts/features'
import { SectorReportPrintButton } from './print/SectorReportPrintButton'

// Types
import type { SearchParamsType } from '@/types/coreTypes'

export function SectorReport({ searchParams }: SearchParamsType) {
  return (
    <div className="space-y-4">
      <Topbar
        title="Resultados por setor"
        primaryCta={
          <PermissionGate permissions={['reports:sector_result:edit']}>
            <SectorReportPrintButton />
          </PermissionGate>
        }
      />

      {/* Filters */}
      <FiltersBar searchParams={searchParams} />

      {/* Sector Cards Grid */}
      <SectorCardsGrid searchParams={searchParams} />

      {/* O modelo do relatório de custos do legado (Maicol, 01/01/2027): o
          custo e o ponto de equilíbrio de cada setor. PRO, com a Base de
          custos */}
      <FeatureGate features={[FEATURES.COSTS.COST_BASE]}>
        <SectorBreakEvenTable searchParams={searchParams} />
      </FeatureGate>
    </div>
  )
}
