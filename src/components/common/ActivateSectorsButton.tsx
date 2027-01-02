'use client'

// O caminho da conta sem produto até Configurações › Setores (31/12/2026). A
// conta nova nasce sem produtos: a lista sugerida de cada setor só entra
// quando a empresa ativa o setor, e nenhuma tela do caminho dizia isso.

import Link from 'next/link'
import { IconArrowRight } from '@tabler/icons-react'

import { Button } from '@/components/ui/button'
import { usePermissions } from '@/hooks/usePermissions'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'

const SECTORS_PATH = '/configuracoes/empresa-e-sistema/setores'

/** Ativar o setor pede o recurso do plano e a permissão de editar setores. */
export function useCanActivateSectors() {
  const { canManageSectors } = usePlanFeatures()
  const { hasPermission } = usePermissions()
  return canManageSectors() && hasPermission('company_settings:sectors:edit')
}

export function ActivateSectorsButton() {
  return (
    <Button asChild RightIcon={IconArrowRight}>
      <Link href={SECTORS_PATH}>Ativar setores</Link>
    </Button>
  )
}
