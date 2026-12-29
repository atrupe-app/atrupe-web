import { SimpleProcesses } from './components/SimpleProcesses'
import { FeatureGate } from '@/components/common/FeatureGate'
import { PermissionGate } from '@/components/common/PermissionGate'

// Consts
import { FEATURES } from '@/consts/features'

export function metadata() {
  return { title: 'Processos' }
}

// Processos no LITE (Maicol, 29/12/2026): o que a venda acrescenta ao item
// (acabamento, serviço a mais, pedágio) é um processo, com o mesmo nome em
// todos os planos. No LITE tem preço e tabelas; no PRO o cadastro de
// Processos monta a composição e o custo.
export default function SimpleProcessesPage() {
  return (
    <PermissionGate
      permissions={['product_settings:products:view']}
      fallback={
        <div className="p-4">
          Você não tem permissão para visualizar os processos.
        </div>
      }
    >
      <FeatureGate
        features={[
          FEATURES.PRODUCTS.PRODUCT_COMPOSITION,
          FEATURES.COSTS.COST_BASE,
        ]}
        wall={{
          title: 'Processos',
          description:
            'O que pode ser acrescentado a um item do pedido: acabamentos, serviços a mais e despesas cobradas à parte.',
          pageTitle: true,
        }}
      >
        <SimpleProcesses />
      </FeatureGate>
    </PermissionGate>
  )
}
