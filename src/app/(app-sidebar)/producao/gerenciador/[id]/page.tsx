import { SectorScreen } from '../components/SectorScreen'
import { FeatureGate } from '@/components/common/FeatureGate'
import { PermissionGate } from '@/components/common/PermissionGate'

// Consts
import { FEATURES } from '@/consts/features'

export function metadata() {
  return { title: 'Gerenciador do setor' }
}

// A tela de um setor (GP-45): o quadro no coletivo, a fila do dia no
// individual, a mesma guarda de permissão e plano da entrada
export default function Page({ params }: { params: { id: string } }) {
  return (
    <PermissionGate
      permissions={['production:production:view']}
      fallback={
        <div className="p-4">
          Você não tem permissão para visualizar a produção.
        </div>
      }
    >
      <FeatureGate
        features={[
          FEATURES.PRODUCTION.PRODUCTION_MANAGER,
          FEATURES.PRODUCTION.SECTOR_BOARD,
        ]}
        wall={{
          title: 'Gerenciador de produção',
          description:
            'A fila de cada setor, com agenda, quem está trabalhando e o tempo medido.',
          pageTitle: true,
        }}
      >
        <SectorScreen id={params.id} />
      </FeatureGate>
    </PermissionGate>
  )
}
