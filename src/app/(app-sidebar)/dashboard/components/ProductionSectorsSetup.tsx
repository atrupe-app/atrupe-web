'use client'

// "Seus setores de produção" (área 9 §4.16; Maicol, 26/11/2026). A conta que
// entra no LITE diz em quais setores produz: cada etapa de cobrança dos
// produtos aponta um deles, e deles saem os ícones da Agenda de entrega.
//
// Em 27/11/2026 a janela "Por onde passam os trabalhos?" saiu: a faixa do
// painel leva à tela de Setores, que é onde a empresa ativa (com a lista de
// produtos do setor, na primeira vez), cria e renomeia. Lá, o aviso
// acompanha até a pessoa dizer que terminou.

import Link from 'next/link'
import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { IconArrowRight, IconBuildingFactory2 } from '@tabler/icons-react'

import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { createItemNew, getItem } from '@/actions/_cruds'
import { FEATURES } from '@/consts/features'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { usePermissions } from '@/hooks/usePermissions'
import { usePlanErrorToast } from '@/hooks/usePlanErrorToast'

type Setup = { done: boolean; sectors: unknown[] }

const QUERY_KEY = ['production-sectors-setup']
const SECTORS_PATH = '/configuracoes/empresa-e-sistema/setores'

/** A etapa ainda está por fazer? Só no LITE em diante, para quem edita. */
function usePendingSetup() {
  const { hasFeature } = usePlanFeatures()
  const { hasPermission } = usePermissions()
  const enabled =
    hasFeature(FEATURES.PRODUCTS.PRODUCT_PRODUCTION_STAGES) &&
    hasPermission('company_settings:sectors:edit')

  const { data } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: async () => {
      const res = await getItem({ route: '/sector/production-setup' })
      const setup = res.data as Setup | undefined
      // Só com a lista de setores: um corpo de outro formato (erro, API de
      // mentira da fronteira) não mostra a faixa
      return res.success && Array.isArray(setup?.sectors) ? setup : null
    },
    enabled,
  })
  return enabled && !!data && !data.done
}

/** A faixa do painel: leva à tela de Setores. */
export function ProductionSectorsBanner() {
  const pending = usePendingSetup()
  if (!pending) return null

  return (
    <Link
      href={SECTORS_PATH}
      className="w-full rounded-lg border border-brand-200 bg-brand-50 p-4 flex items-center gap-3 hover:bg-brand-100 transition-colors group text-left animate-in fade-in-0 duration-base"
    >
      <div className="flex-shrink-0 h-10 w-10 rounded-full bg-brand-100 flex items-center justify-center">
        <Icon
          icon={IconBuildingFactory2}
          size="md"
          className="text-brand-600"
        />
      </div>
      <div className="flex-1">
        <p className="text-sm font-semibold text-brand-800">
          Monte o fluxo de produção da sua empresa
        </p>
        <p className="text-sm text-brand-600">
          Diga por quais setores os trabalhos passam até a entrega. É por eles
          que você acompanha a produção na Agenda de entrega.
        </p>
      </div>
      <Icon
        icon={IconArrowRight}
        size="md"
        className="text-brand-400 group-hover:text-brand-600 transition-colors"
      />
    </Link>
  )
}

/** O aviso no alto da tela de Setores, até a pessoa dizer que terminou. */
export function ProductionSectorsNotice() {
  const pending = usePendingSetup()
  const queryClient = useQueryClient()
  const { notifyActionError } = usePlanErrorToast()
  const [saving, setSaving] = useState(false)
  if (!pending) return null

  const finish = async () => {
    setSaving(true)
    const res = await createItemNew({ route: '/sector/production-setup/done' })
    setSaving(false)
    if (!res.success) {
      notifyActionError(res)
      return
    }
    queryClient.invalidateQueries({ queryKey: QUERY_KEY })
  }

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-brand-200 bg-brand-50 p-4">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-brand-800">
          Por onde passam os trabalhos?
        </p>
        <p className="text-sm text-brand-600">
          Ative os setores por onde os trabalhos da sua empresa passam até a
          entrega, como criação, impressão, acabamento e instalação, e crie os
          que faltarem. Cada setor ativo vira uma etapa na Agenda de entrega.
        </p>
      </div>
      <Button type="button" onClick={finish} disabled={saving}>
        Já arrumei os setores
      </Button>
    </div>
  )
}
