// Components
import { RentalReport } from './components/RentalReport'
import { PermissionGate } from '@/components/common/PermissionGate'
import { FeatureGate } from '@/components/common/FeatureGate'

// Consts
import { FEATURES } from '@/consts/features'
import { RENTAL_SWITCH } from '@/lib/plans/companySwitches'

// Types
import type { SearchParamsType } from '@/types/coreTypes'

export function metadata() {
  return {
    title: 'Resultado da locação',
  }
}

// O que cada painel recebeu, custou e deixou (área 14; Maicol, 01/01/2027).
// PRO: o custo vem do patrimônio, da Base de custos
export default function RentalReportPage({ searchParams }: SearchParamsType) {
  return (
    <PermissionGate
      requireAll
      permissions={[
        'reports:sector_result:view',
        'values:values:view',
        'cost:base:view',
      ]}
      fallback={
        <div className="p-4 text-center">
          <h3 className="type-card-title mb-2">Acesso restrito</h3>
          <p className="text-gray-600">
            Você não tem permissão para visualizar o resultado da locação.
          </p>
        </div>
      }
    >
      <FeatureGate
        features={[FEATURES.COSTS.COST_BASE]}
        wall={{
          title: 'Resultado da locação',
          description: 'O que cada painel recebeu, custou e deixou no período.',
          pageTitle: true,
        }}
      >
        <FeatureGate
          features={[FEATURES.PRODUCTS.RENTAL]}
          wall={{
            title: 'Resultado da locação',
            description:
              'O que cada painel recebeu, custou e deixou no período.',
            pageTitle: true,
            companySwitch: RENTAL_SWITCH,
          }}
        >
          <RentalReport searchParams={searchParams} />
        </FeatureGate>
      </FeatureGate>
    </PermissionGate>
  )
}
