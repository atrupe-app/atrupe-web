'use client'

// O cabeçalho do orçamento e da venda rápida. A venda rápida se diferencia
// pelo título e pelo selo ao lado do status, no cabeçalho padrão: a faixa
// colorida mudava a diagramação e o tamanho do título (revisão do LITE,
// 11/11/2026)

import type { ReactNode } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'

import { IconChartPie } from '@tabler/icons-react'

import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { Topbar } from '@/components/common/Topbar'
import { PermissionGate } from '@/components/common/PermissionGate'
import { QuickSaleBadge } from '@/components/common/QuickSaleBadge'
import { getQuickSaleSettings } from '@/actions/quick-sale'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { FEATURES } from '@/consts/features'
import { quotationsStatusObj } from '@/consts/quotations'
import type { QuotationType } from '@/types/sales/quotation'

interface Props {
  data: QuotationType
  previousUrl: string
  // A situação mostrada, quando não é a do orçamento (a venda enviada ao
  // caixa aparece como aprovada)
  status?: string
  primaryCta?: JSX.Element
  // O atalho do resultado previsto, nas telas em que a venda ainda está
  // sendo negociada
  withResult?: boolean
}

export function QuotationTopbar({
  data,
  previousUrl,
  status,
  primaryCta,
  withResult,
}: Props) {
  const { hasFeature } = usePlanFeatures()
  const quickSale = !!data?.quickSale
  const { data: settingsRes } = useQuery({
    staleTime: Infinity,
    queryKey: ['quick-sale-settings'],
    queryFn: () => getQuickSaleSettings(),
    enabled: quickSale,
  })
  const defaultClientId = settingsRes?.success
    ? settingsRes.data?.clientId
    : undefined
  // O cliente padrão da configuração não é cliente informado (VR-2)
  const withoutClient =
    quickSale && (!data?.client?.id || data.client.id === defaultClientId)

  const reference = `${data?.serie?.quotation || ''}-${data?.serie?.code || ''}`
  const tags: ReactNode = quickSale ? <QuickSaleBadge size="default" /> : null

  // Custo e margem da venda (ORC-8): permissão própria, valores e a base de
  // custos, e ao menos um item (18/12/2026). Só o ícone, ao lado do sino: o
  // resultado não fica à vista de quem está ao lado na tela (30/12/2026)
  const hasItems = (data?.quotationItems?.length ?? 0) > 0
  const resultCta: ReactNode =
    withResult && hasItems && hasFeature(FEATURES.COSTS.COST_BASE) ? (
      <PermissionGate
        requireAll
        permissions={['sale:quotation_result:view', 'values:values:view']}
      >
        <Button asChild type="button" size="iconMd" variant="neutralOutline">
          <Link
            href={`/vendas/orcamentos/${data.id}/resultado`}
            aria-label="Resultado previsto"
            title="Resultado previsto"
          >
            <Icon icon={IconChartPie} size="md" />
          </Link>
        </Button>
      </PermissionGate>
    ) : null

  return (
    <Topbar
      title={`${quickSale ? 'Venda rápida' : 'Orçamento'} #${reference}`}
      supportText={
        // Até a configuração chegar, não mostra o cliente padrão como se
        // fosse o informado
        quickSale && !settingsRes
          ? ''
          : withoutClient
            ? 'Cliente não informado'
            : data?.client?.name || ''
      }
      previousPage={previousUrl}
      badge={
        quotationsStatusObj[status || data?.status] || {
          text: 'Desconhecido',
          variant: 'neutralLight',
        }
      }
      tags={tags}
      // As vendas rápidas do dia, a partir da venda (VR-9, 11/11/2026)
      secondaryCta={
        quickSale ? (
          <Button type="button" variant="neutralOutline" asChild>
            <Link href={`/vendas/vendas-de-hoje?venda=${data.id}`}>
              Vendas de hoje
            </Link>
          </Button>
        ) : undefined
      }
      primaryCta={primaryCta}
      iconCta={resultCta}
    />
  )
}
