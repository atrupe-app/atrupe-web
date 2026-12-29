import { SeparateMaterials } from './components/SeparateMaterials'
import { FeatureGate } from '@/components/common/FeatureGate'
import { PermissionGate } from '@/components/common/PermissionGate'

// Types
import type { SearchParamsType } from '@/types/coreTypes'

// Consts
import { FEATURES } from '@/consts/features'

export function metadata() {
  return { title: 'Separar materiais' }
}

// Sem item no menu: serve para arrumar o que veio do sistema antigo, e quem
// precisa abre pelo endereço (23/12/2026)
export default function SeparateMaterialsPage({
  searchParams,
}: SearchParamsType) {
  return (
    <PermissionGate
      permissions={['product_settings:products:edit']}
      fallback={
        <div className="p-4">Você não tem permissão para editar produtos.</div>
      }
    >
      <FeatureGate
        features={[FEATURES.COSTS.COST_BASE]}
        wall={{
          title: 'Separar materiais',
          description:
            'Passe para Materiais o que foi cadastrado como produto e é matéria-prima.',
          pageTitle: true,
        }}
      >
        <SeparateMaterials searchParams={searchParams} />
      </FeatureGate>
    </PermissionGate>
  )
}
