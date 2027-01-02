'use client'

import { useSession } from 'next-auth/react'

import { usePermissions } from '@/hooks/usePermissions'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { useQuickSaleEnabled } from '@/hooks/queries/useQuickSaleEnabled'
import { planAllowsUsers } from '@/lib/plans/planAccess'
import { DEMO_DATA } from '@/lib/demo'

import { navPermissionAllowed } from './navAccess'

import type { MainNavigationType } from '@/consts/nav'

/**
 * Se a pessoa vê um item do menu: a permissão do cargo, o recurso do plano e
 * o módulo contratado. É a regra do menu lateral, usada também pelos atalhos
 * do painel inicial (01/12/2026), para os dois mostrarem as mesmas telas.
 */
export function useNavItemAccess() {
  const { data: session } = useSession()
  const { hasAnyPermission, hasAllPermissions } = usePermissions()
  const { hasFeature, hasAnyFeature, hasAllFeatures } = usePlanFeatures()
  // "Usar venda rápida" desligado em Configurações › Vendas tira o item
  const quickSaleEnabled = useQuickSaleEnabled()

  return (item: MainNavigationType): boolean => {
    // Tela de demonstração (dados de exemplo): só com a flag
    if (item.demo && !DEMO_DATA) return false

    if (item.path?.includes('novo=venda-rapida') && !quickSaleEnabled) {
      return false
    }

    // A regra de permissão do item, a mesma do menu do celular (navAccess)
    if (
      !navPermissionAllowed(item, {
        isAdmin: session?.user?.isAdmin,
        grantedPermissions: session?.user?.permissions,
        hasAnyPermission,
        hasAllPermissions,
      })
    ) {
      return false
    }

    // O módulo contratado à parte (recurso adicional da assinatura)
    if (item.requiredModule && !hasFeature(item.requiredModule)) return false

    // Recurso do plano que o item exige (declarado em consts/nav.ts)
    if (
      item.requiredFeature &&
      !(item.requireAllFeatures ? hasAllFeatures : hasAnyFeature)(
        Array.isArray(item.requiredFeature)
          ? item.requiredFeature
          : [item.requiredFeature],
      )
    ) {
      return false
    }

    // A tela foi para outro lugar neste plano (Papéis em Materiais no PRO)
    if (item.hiddenWithFeature && hasFeature(item.hiddenWithFeature)) {
      return false
    }

    // Os gerenciadores do LITE (26/12/2026): onde a configuração completa de
    // "Produção" aparece (telas de demonstração, PRO e ELITE), ela toma o
    // lugar e este item some, para não haver dois "Produção" no menu
    if (
      item.path === '/configuracoes/gerenciadores-de-producao' &&
      DEMO_DATA &&
      (hasFeature('production_manager') || hasFeature('sector_board'))
    ) {
      return false
    }

    // Controle de Colaboradores e Usuários - baseado no limite de usuários
    // (-1 e a chave ausente são ilimitados; só o limite 0 esconde)
    if (item.path?.includes('/colaboradores-e-usuarios')) {
      return planAllowsUsers(session?.company?.plan?.limits)
    }

    return true
  }
}
