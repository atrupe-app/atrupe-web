import { SectorManagers } from './components/SectorManagers'
import { FeatureGate } from '@/components/common/FeatureGate'
import { PermissionGate } from '@/components/common/PermissionGate'

// Consts
import { FEATURES } from '@/consts/features'

export function metadata() {
  return { title: 'Gerenciadores de produção' }
}

// Os gerenciadores do LITE (Maicol, 26/12/2026): um por setor de produção,
// com o nome, a situação e quem acessa. São os mesmos cadastros que o ELITE
// configura por inteiro em Configurações › Produção.
export default function SectorManagersPage() {
  return (
    <PermissionGate
      permissions={['company_settings:sectors:view']}
      fallback={
        <div className="p-4">
          Você não tem permissão para configurar os gerenciadores de produção.
        </div>
      }
    >
      <FeatureGate
        features={[FEATURES.PRODUCTS.DELIVERY_PRODUCTION_STAGES]}
        wall={{
          title: 'Gerenciadores de produção',
          description: 'Um gerenciador para cada setor, com quem acessa.',
          pageTitle: true,
        }}
      >
        <SectorManagers />
      </FeatureGate>
    </PermissionGate>
  )
}
