'use client'

// React
import { useState } from 'react'

// Components
import { BetaDialog } from '../../components/BetaDialog'

// UI
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

// Actions
import { fetchBetaStatus } from '@/actions/betaChannel'

// Libs
import { formatToLocaleDateTime } from '@/lib/formatDate'
import { BETA_APP_URL, hostOf } from '@/config/channels'

// Third-party
import { useQuery } from '@tanstack/react-query'

/**
 * O beta da empresa (plano de 02/12/2026). Ligado, todos os usuários da
 * empresa entram pelo endereço do beta e experimentam os novos recursos e
 * melhorias antes da publicação para todos, sobre os mesmos dados; desligado,
 * voltam ao endereço de sempre e continuam de onde pararam.
 */
export function BetaVersion({ companyId }: { companyId: string }) {
  // O sentido fica guardado ao abrir: a chave relida depois de salvar não
  // troca o texto do diálogo enquanto ele fecha.
  const [dialog, setDialog] = useState({ open: false, turningOn: true })

  const { data, isLoading } = useQuery({
    queryKey: ['beta-channel', 'status', companyId],
    queryFn: () => fetchBetaStatus(companyId),
  })
  const status = data?.success ? data.data : null

  if (isLoading || !status) return null

  const turningOn = !status.enabled

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle className="text-gray-700">Beta</CardTitle>
          <Badge variant={status.enabled ? 'successLight' : 'neutralLight'}>
            {status.enabled
              ? `Ligado${status.since ? ` desde ${formatToLocaleDateTime(status.since)}` : ''}`
              : 'Desligado'}
          </Badge>
        </div>
        <p className="text-sm text-gray-600">
          Na versão nova, a empresa usa os novos recursos e melhorias do Atrupe
          antes da publicação para todos, com os mesmos dados. Ligado, todos os
          usuários desta empresa entram por {hostOf(BETA_APP_URL)}. Desligado,
          voltam ao endereço de sempre e continuam de onde pararam. A troca vale
          em até 15 segundos, e quem estiver com o sistema aberto é levado ao
          login certo.
        </p>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-3 px-6 pb-5">
        <Button
          type="button"
          size="sm"
          variant={turningOn ? 'default' : 'neutralOutline'}
          disabled={turningOn && !status.betaOpen}
          onClick={() => setDialog({ open: true, turningOn })}
        >
          {turningOn ? 'Passar para a versão nova' : 'Voltar para a atual'}
        </Button>
        {turningOn && !status.betaOpen ? (
          <span className="text-sm text-gray-600">
            A versão nova ainda não está aberta.
          </span>
        ) : null}
      </CardContent>

      <BetaDialog
        open={dialog.open}
        setOpen={(open) => setDialog((current) => ({ ...current, open }))}
        companyId={companyId}
        turningOn={dialog.turningOn}
      />
    </Card>
  )
}
