'use client'

// React
import { useRouter } from '@/hooks/useRouter'
import { Dispatch, SetStateAction, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'

// UI
import { TooltipProvider } from '@/components/ui/tooltip'

// Components
import { ActionButton } from '@/components/common/ActionButton'
import { PermissionGate } from '@/components/common/PermissionGate'
import { FeatureGate } from '@/components/common/FeatureGate'
import { UncategorizedDialog } from './UncategorizedDialog'
import { TransferDialog } from '../../controle-de-caixa/components/CashDayDialogs'

// Actions
import { getBankAccounts } from '@/actions/cash-accounts'

// Consts
import { FEATURES } from '@/consts/features'

// Icons
import {
  IconEye,
  IconEyeOff,
  IconArrowsLeftRight,
  IconTags,
} from '@tabler/icons-react'

// Types
import { SearchParamsType } from '@/types/coreTypes'

interface Props extends SearchParamsType {
  // Contas a receber e a pagar passam a permissão de ver a tela delas
  viewPermissions?: string[]
  showTotals: boolean
  setShowTotals: Dispatch<SetStateAction<boolean>>
  // A Transferência entre contas (PAD-1), só no Fluxo financeiro
  allowTransfer?: boolean
}

export function TopActions({
  showTotals,
  setShowTotals,
  viewPermissions = ['financial:flow:view'],
  allowTransfer = false,
}: Props) {
  const router = useRouter()
  const queryClient = useQueryClient()
  // O mesmo gesto e a mesma janela do Controle de caixa (PAD-1)
  const [transferOpen, setTransferOpen] = useState(false)
  // Os lançamentos sem categoria, com a sugestão de cada um (AF-4)
  const [uncategorizedOpen, setUncategorizedOpen] = useState(false)
  const { data: accountsRes } = useQuery({
    // Carrega junto com a tela: a transferência só aparece com duas contas
    enabled: allowTransfer,
    queryKey: ['bank-accounts'],
    queryFn: () => getBankAccounts(),
  })
  const accounts = (accountsRes?.data || []).filter(
    (account) => account.isActive,
  )

  const handleShowTotals = () => {
    setShowTotals(!showTotals)
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <TooltipProvider>
        {/* EC-23: mostrar os totais só muda a forma de ver a lista; basta a
            permissão de visualizar. A ordem e a data da lista foram para
            "Mais filtros" (Maicol, 22/12/2026) */}
        <PermissionGate permissions={viewPermissions}>
          <ActionButton
            tooltip={showTotals ? 'Ocultar totais' : 'Mostrar totais'}
            size="iconMd"
            variant="neutralOutline"
            Icon={showTotals ? IconEyeOff : IconEye}
            onClick={handleShowTotals}
          />
        </PermissionGate>
        {allowTransfer && (
          <PermissionGate permissions={['financial:flow:edit']}>
            <ActionButton
              tooltip="Lançamentos sem categoria"
              size="iconMd"
              variant="neutralOutline"
              Icon={IconTags}
              onClick={() => setUncategorizedOpen(true)}
            />
            <UncategorizedDialog
              open={uncategorizedOpen}
              onOpenChange={setUncategorizedOpen}
              onDone={() => {
                queryClient.invalidateQueries()
                router.refresh()
              }}
            />
          </PermissionGate>
        )}
        {/* Transferir pede duas contas (18/12/2026) */}
        {allowTransfer && accounts.length > 1 && (
          <FeatureGate features={[FEATURES.FINANCIAL.CASH_CONTROL]}>
            <PermissionGate permissions={['financial:cash_control:create']}>
              <ActionButton
                tooltip="Transferência entre contas"
                size="iconMd"
                variant="neutralOutline"
                Icon={IconArrowsLeftRight}
                onClick={() => setTransferOpen(true)}
              />
              <TransferDialog
                open={transferOpen}
                accounts={accounts}
                onOpenChange={() => setTransferOpen(false)}
                onDone={() => {
                  queryClient.invalidateQueries()
                  router.refresh()
                }}
              />
            </PermissionGate>
          </FeatureGate>
        )}
      </TooltipProvider>
    </div>
  )
}
