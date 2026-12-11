'use client'

// A configuração da frente de caixa em Configurações › Financeiro (14/11/2026):
// é trabalho do administrador (FC-15), não do operador. Na tela do caixa a
// engrenagem só aparece até o primeiro caixa ser aberto.
//
// "Usar frente de caixa" (Maicol, 11/12/2026): ela vem desligada, em todos os
// planos. Desligada, a API tira o recurso da sessão, e o menu, as vendas e as
// outras telas a escondem; ligada, aparece em tudo. Quem já usava ficou
// ligado.

// React
import { useState } from 'react'

// UI
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { CashFrontSettingsDialog } from '../../../financeiro/frente-de-caixa/components/CashFrontSettingsDialog'

// Third-party
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

// Actions / Hooks
import { getItem, updateItemNew } from '@/actions/_cruds'
import { useRefreshCompanySession } from '@/hooks/useRefreshCompanySession'
import { usePlanErrorToast } from '@/hooks/usePlanErrorToast'

// Icons
import { IconArrowRight } from '@tabler/icons-react'

export type CashFrontUsage = { available: boolean; enabled: boolean }

export const CASH_FRONT_USAGE_KEY = ['cash-front-usage']

/** Se o plano tem a frente de caixa e se a empresa a ligou. */
export function useCashFrontUsage() {
  return useQuery({
    queryKey: CASH_FRONT_USAGE_KEY,
    queryFn: async () => {
      const res = await getItem({ route: '/financial/pdv-usage' })
      return res.success ? (res.data as CashFrontUsage) : null
    },
  })
}

export function CashFrontSettings({ enabled }: { enabled: boolean }) {
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const queryClient = useQueryClient()
  const { refresh } = useRefreshCompanySession()
  const { notifyActionError } = usePlanErrorToast()

  const change = async (value: boolean) => {
    setSaving(true)
    const res = await updateItemNew({
      route: '/financial/pdv-usage',
      data: { enabled: value },
    })
    if (!res.success) {
      setSaving(false)
      notifyActionError(res)
      return
    }
    queryClient.setQueryData(CASH_FRONT_USAGE_KEY, res.data)
    // O menu e as telas leem os recursos da sessão
    await refresh()
    queryClient.invalidateQueries()
    setSaving(false)
    toast.success(
      value ? 'Frente de caixa ligada' : 'Frente de caixa desligada',
    )
  }

  return (
    <div className="flex items-center gap-3">
      <label className="flex cursor-pointer items-center gap-2 text-sm">
        <Switch
          checked={enabled}
          disabled={saving}
          onCheckedChange={change}
          aria-label="Usar frente de caixa"
        />
        Usar
      </label>
      {enabled ? (
        <Button
          variant="neutralOutline"
          RightIcon={IconArrowRight}
          onClick={() => setOpen(true)}
        >
          Configurar
        </Button>
      ) : null}
      {enabled ? (
        <CashFrontSettingsDialog
          open={open}
          onDone={() =>
            queryClient.invalidateQueries({ queryKey: ['cash-front'] })
          }
          onOpenChange={setOpen}
        />
      ) : null}
    </div>
  )
}
