'use client'

// Seguir a ordem do fluxo (Maicol, 27/11/2026). No LITE não há dependência
// entre os setores: cada um conclui quando quiser. No PRO a composição
// desenha o fluxo, e a empresa escolhe aqui se a tarefa espera a etapa
// anterior. Nasce desligada, para nada mudar em quem sobe de plano. O
// agendamento do ELITE usa as dependências nos dois casos.

import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { Card, CardContent } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { getItem, putItemNew } from '@/actions/_cruds'
import { usePermissions } from '@/hooks/usePermissions'
import { usePlanErrorToast } from '@/hooks/usePlanErrorToast'

const QUERY_KEY = ['production-flow-order']

export function FlowOrderCard() {
  const queryClient = useQueryClient()
  const { hasPermission } = usePermissions()
  const { notifyActionError } = usePlanErrorToast()
  const [saving, setSaving] = useState(false)
  const canEdit = hasPermission('production:production:edit')

  const { data } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: async () => {
      const res = await getItem({ route: '/production/flow-order' })
      return res.success ? (res.data as { followFlow: boolean }) : null
    },
  })

  const change = async (followFlow: boolean) => {
    setSaving(true)
    const res = await putItemNew({
      route: '/production/flow-order',
      data: { followFlow },
    })
    setSaving(false)
    if (!res.success) {
      notifyActionError(res)
      return
    }
    queryClient.setQueryData(QUERY_KEY, { followFlow })
    queryClient.invalidateQueries({ queryKey: ['production'] })
    toast.success(
      followFlow
        ? 'A produção passa a seguir a ordem do fluxo'
        : 'Cada setor conclui quando quiser',
    )
  }

  if (!data) return null

  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-4 p-4">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-gray-800">
            Seguir a ordem do fluxo
          </p>
          <p className="text-sm text-gray">
            Ligada, a tarefa só começa depois que a etapa anterior da composição
            termina ou libera. Desligada, cada setor conclui a sua tarefa quando
            quiser, e o fluxo serve só para organizar.
          </p>
        </div>
        <Switch
          checked={data.followFlow}
          disabled={!canEdit || saving}
          onCheckedChange={change}
        />
      </CardContent>
    </Card>
  )
}
