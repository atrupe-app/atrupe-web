'use client'

// Separar materiais (23/12/2026). No sistema antigo, produto e material eram
// um cadastro só, e a migração traz todos como produto. Aqui a pessoa marca o
// que é material e passa tudo de uma vez para Materiais. Dá para voltar atrás
// pela aba "Já separados".

// Next
import Link from 'next/link'

// UI
import { Button } from '@/components/ui/button'

// Components
import { Topbar } from '@/components/common/Topbar'
import { SeparateTable } from './SeparateTable'

// Types
import type { SearchParamsType } from '@/types/coreTypes'

// Actions
import { getSeparateProducts } from '@/actions/separate-materials'

// Third-party
import { useQuery } from '@tanstack/react-query'

const useSeparateProducts = (separated: boolean) =>
  useQuery({
    queryKey: ['separate-materials', separated],
    queryFn: () => getSeparateProducts({ separated }),
    // A lista inteira só é lida ao abrir a tela e depois de gravar
    refetchOnWindowFocus: false,
  })

export function SeparateMaterials({ searchParams }: SearchParamsType) {
  const separated = searchParams?.aba === 'separados'
  const products = useSeparateProducts(false)
  const moved = useSeparateProducts(true)
  const list = separated ? moved : products

  return (
    <div className="space-y-5">
      <Topbar
        title="Separar materiais"
        supportText="Marque o que é matéria-prima: sai de Produtos e entra em Materiais"
        tabs={[
          {
            value: 'produtos',
            tab: 'produtos',
            label: 'Produtos',
            count: products.data?.total,
          },
          {
            value: 'separados',
            tab: 'separados',
            label: 'Já separados',
            count: moved.data?.total,
          },
        ]}
        activeTab={separated ? 'separados' : 'produtos'}
        paramName="aba"
        countsLoading={products.isLoading || moved.isLoading}
        secondaryCta={
          <Button asChild variant="neutralOutline">
            <Link href="/configuracoes/produtos/materiais">Ver Materiais</Link>
          </Button>
        }
      />
      {/* A marcação é de uma aba: trocar de aba começa do zero */}
      <SeparateTable
        key={String(separated)}
        searchParams={searchParams}
        separated={separated}
        products={list.data?.data ?? []}
        everyProduct={[
          ...(products.data?.data ?? []),
          ...(moved.data?.data ?? []),
        ]}
        total={list.data?.total ?? 0}
        isLoading={list.isLoading}
        failure={
          list.data?.success === false || list.isError
            ? list.data?.message || 'Tente de novo em instantes.'
            : undefined
        }
        onRetry={() => list.refetch()}
      />
    </div>
  )
}
