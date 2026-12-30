'use client'

// Next
import { FILTER_FLEX } from '@/components/common/TableHeader'
import { useSearchParams } from 'next/navigation'
import { useRouter } from '@/hooks/useRouter'

// Components
import { SelectBasic } from '@/components/common/form/FormSelect'
import { InfoHint } from '@/components/common/InfoHint'
import { FeatureGate } from '@/components/common/FeatureGate'

// Hooks / Store / Consts
import { FEATURES } from '@/consts/features'
import { updateFilterParam } from '@/lib/filter-utils'
import { useSector } from '@/hooks/queries/useSector'
import {
  offeredGroups,
  useProductGroupWithSector,
} from '@/hooks/queries/useProductGroup'

// Types
import type { SearchParamsType } from '@/types/coreTypes'

// Setor e grupo filtram a lista (decisão do produto, 26/10/2026): com
// dezenas de produtos, só a busca por texto não bastava. O grupo segue o
// setor escolhido. O filtro de composição (CP-17) é do PRO.
export function ProductsFilter({ searchParams }: SearchParamsType) {
  const router = useRouter()
  const params = useSearchParams()
  const { data: sectors } = useSector({ isProductionStage: true })
  // Todos os setores, para saber quais estão inativos ao montar os grupos
  const { data: allSectors } = useSector()
  const { data: groupsBySector } = useProductGroupWithSector()

  if (!searchParams) return null

  const sectorId = searchParams?.sectorId || 'all'
  // Só os setores ativos (regra do Maicol, 30/12/2026: toda lista de setor
  // mostra só os ativos). O setor que já está no filtro continua visível,
  // para o campo não ficar vazio com a lista filtrada
  const shownSectors = (sectors || []).filter(
    (sector) => sector.isActive || sector.id === sectorId,
  )
  const sectorOptions = shownSectors.map((sector) => ({
    value: sector.id,
    label: sector.name,
  }))
  // O grupo de setor inativo também sai da lista
  const inactiveIds = new Set(
    (allSectors || [])
      .filter((sector) => !sector.isActive)
      .map((sector) => sector.id),
  )
  const groupOptions = (groupsBySector || [])
    .filter(
      (entry) =>
        !inactiveIds.has(entry.sectorId) || entry.sectorId === sectorId,
    )
    .filter((entry) => sectorId === 'all' || entry.sectorId === sectorId)
    .flatMap((entry) =>
      // Só os grupos ativos; o que já está no filtro continua visível
      offeredGroups(entry.groups, searchParams?.categoryId).map((group) => ({
        value: group.id,
        label:
          sectorId === 'all' ? `${group.name} · ${entry.sector}` : group.name,
      })),
    )

  const set = (key: string, value: string) =>
    updateFilterParam(key, value, { router, params })

  // Os três filtros de todos os planos cabem na linha da busca a partir de
  // 1280 px de tela (07/12/2026): com 220 px cada, a Ordem caía sozinha
  // para a linha de baixo
  return (
    <>
      <SelectBasic
        name="setor"
        label="Setor"
        className={FILTER_FLEX.md}
        options={[{ value: 'all', label: 'Todos' }, ...sectorOptions]}
        value={sectorId}
        onChange={(value) => {
          // Trocar o setor limpa o grupo, que é por setor
          if (searchParams?.categoryId) set('categoryId', 'all')
          set('sectorId', String(value))
        }}
      />
      <SelectBasic
        name="grupo"
        label="Grupo"
        className={FILTER_FLEX.md}
        options={[{ value: 'all', label: 'Todos' }, ...groupOptions]}
        value={searchParams?.categoryId || 'all'}
        onChange={(value) => set('categoryId', String(value))}
      />
      {/* LITE part3, item 4 (28/10/2026): a ordem de cadastro por padrão e
          as variações sob o produto só quando pedidas */}
      <SelectBasic
        name="ordem"
        label="Ordem"
        className={FILTER_FLEX.md}
        options={[
          { value: 'all', label: 'Ordem de cadastro' },
          { value: 'nome', label: 'Nome (A–Z)' },
        ]}
        value={searchParams?.ordem || 'all'}
        onChange={(value) => set('ordem', String(value))}
      />
      {/* Variações são do LITE em diante (PV-6, revista em 27/10/2026): no
          START o filtro não aparece (decisão de 17/11/2026, D1) */}
      <FeatureGate features={[FEATURES.PRODUCTS.PRODUCT_COMPOSITION]}>
        <SelectBasic
          name="variacoes"
          label="Variações"
          labelSuffix={
            <InfoHint title="Variações">
              <p>
                Variação é o mesmo produto em versões diferentes, como tamanhos,
                cores ou papéis, cada uma com o seu preço.
              </p>
              <p>
                Escolha Mostrar as variações para ver cada versão embaixo do
                produto.
              </p>
            </InfoHint>
          }
          className={FILTER_FLEX.md}
          options={[
            { value: 'all', label: 'Só os produtos' },
            { value: 'mostrar', label: 'Mostrar as variações' },
          ]}
          value={searchParams?.variacoes || 'all'}
          onChange={(value) => set('variacoes', String(value))}
        />
      </FeatureGate>
      <FeatureGate features={[FEATURES.COSTS.COST_BASE]}>
        <SelectBasic
          name="composicao"
          label="Composição"
          className={FILTER_FLEX.md}
          options={[
            { value: 'all', label: 'Todos' },
            { value: 'com', label: 'Com composição' },
            { value: 'sem', label: 'Sem composição' },
          ]}
          value={searchParams?.composicao || 'all'}
          onChange={(value) => set('composicao', String(value))}
        />
      </FeatureGate>
    </>
  )
}
