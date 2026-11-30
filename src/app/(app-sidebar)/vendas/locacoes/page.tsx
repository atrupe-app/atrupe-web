import { OngoingRentals } from './components/OngoingRentals'
import { FeatureGate } from '@/components/common/FeatureGate'
import { PermissionGate } from '@/components/common/PermissionGate'

// Consts
import { FEATURES } from '@/consts/features'
import { RENTAL_SWITCH } from '@/lib/plans/companySwitches'

export function metadata() {
  return { title: 'Locações em andamento' }
}

// As locações em andamento (área 14; Maicol, 28/11/2026): o que está
// alugado, até quando, com o contrato e o Renovar. A locação termina
// sozinha na data do fim e sai da lista.
export default function OngoingRentalsPage() {
  return (
    <PermissionGate
      permissions={['sale:order:view']}
      fallback={
        <div className="p-4">Você não tem permissão para ver as locações.</div>
      }
    >
      <FeatureGate
        features={[FEATURES.PRODUCTS.RENTAL]}
        wall={{
          title: 'Locações em andamento',
          description:
            'O que está alugado, até quando, com o contrato e a renovação.',
          pageTitle: true,
          companySwitch: RENTAL_SWITCH,
        }}
      >
        <OngoingRentals />
      </FeatureGate>
    </PermissionGate>
  )
}
