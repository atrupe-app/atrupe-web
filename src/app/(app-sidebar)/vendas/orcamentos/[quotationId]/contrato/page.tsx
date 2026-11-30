import { RentalContractPage } from './components/RentalContractPage'
import { FeatureGate } from '@/components/common/FeatureGate'
import { PermissionGate } from '@/components/common/PermissionGate'

// Consts
import { FEATURES } from '@/consts/features'
import { RENTAL_SWITCH } from '@/lib/plans/companySwitches'

export function metadata() {
  return { title: 'Contrato de locação' }
}

// O contrato de locação impresso (LC-15, área 14): sai do orçamento, com as
// partes, o bem, o período, os valores e as parcelas, mais as cláusulas do
// modelo da empresa.
export default function ContractPage({
  params,
}: {
  params: { quotationId: string }
}) {
  return (
    <PermissionGate
      permissions={['sale:quotation:view']}
      fallback={
        <div className="p-4">
          Você não tem permissão para ver o contrato deste orçamento.
        </div>
      }
    >
      <FeatureGate
        features={[FEATURES.PRODUCTS.RENTAL]}
        wall={{
          title: 'Contrato de locação',
          description:
            'O contrato para imprimir e assinar, com as parcelas e as cláusulas da empresa.',
          pageTitle: true,
          companySwitch: RENTAL_SWITCH,
        }}
      >
        <RentalContractPage quotationId={params.quotationId} />
      </FeatureGate>
    </PermissionGate>
  )
}
