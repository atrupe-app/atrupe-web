'use client'

// React
import { useState } from 'react'

// UI
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

// Actions
import { fetchBetaStatus, setBetaCompany } from '@/actions/betaChannel'

// Libs
import { formatToLocaleDateTime } from '@/lib/formatDate'
import { BETA_APP_URL } from '@/config/channels'

// Third-party
import { useQuery, useQueryClient } from '@tanstack/react-query'

/**
 * A chave da versão beta da empresa (plano de 02/12/2026). Ligada, todos os
 * usuários da empresa passam a entrar pela versão beta, sobre os mesmos
 * dados; desligada, voltam à versão de sempre e continuam de onde pararam.
 */
export function BetaVersion({ companyId }: { companyId: string }) {
  const queryClient = useQueryClient()
  const [confirming, setConfirming] = useState(false)
  const [saving, setSaving] = useState(false)

  const queryKey = ['beta-channel', 'status', companyId]
  const { data, isLoading } = useQuery({
    queryKey,
    queryFn: () => fetchBetaStatus(companyId),
  })
  const status = data?.success ? data.data : null

  if (isLoading || !status) return null

  const turningOn = !status.enabled
  const betaHost = BETA_APP_URL.replace(/^https?:\/\//, '')

  const handleConfirm = async () => {
    setSaving(true)
    try {
      const res = await setBetaCompany(companyId, turningOn)
      if (!res.success) {
        toast.error(res.message)
        return
      }
      toast.success(
        turningOn
          ? 'A empresa passou para a versão beta.'
          : 'A empresa voltou à versão de sempre.',
      )
      await queryClient.invalidateQueries({ queryKey })
    } finally {
      setSaving(false)
      setConfirming(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle className="text-gray-700">Versão beta</CardTitle>
          <Badge variant={status.enabled ? 'successLight' : 'neutralLight'}>
            {status.enabled
              ? `Ligada${status.since ? ` desde ${formatToLocaleDateTime(status.since)}` : ''}`
              : 'Desligada'}
          </Badge>
        </div>
        <p className="text-sm text-gray-600">
          A versão nova do Atrupe, liberada a empresas escolhidas, sobre os
          mesmos dados. Ligada, todos os usuários desta empresa entram por{' '}
          {betaHost}. Desligada, voltam à versão de sempre e continuam de onde
          pararam. A troca vale em até 15 segundos, e quem estiver com o sistema
          aberto é levado ao login da versão certa.
        </p>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          size="sm"
          variant={turningOn ? 'default' : 'neutralOutline'}
          disabled={turningOn && !status.betaOpen}
          onClick={() => setConfirming(true)}
        >
          {turningOn
            ? 'Passar para a versão beta'
            : 'Voltar à versão de sempre'}
        </Button>
        {turningOn && !status.betaOpen ? (
          <span className="text-sm text-gray-600">
            A versão beta ainda não está no ar.
          </span>
        ) : null}
      </CardContent>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {turningOn
                ? 'Passar a empresa para a versão beta?'
                : 'Voltar a empresa à versão de sempre?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {turningOn
                ? `Todos os usuários desta empresa passam a entrar por ${betaHost}. Quem estiver com o sistema aberto é levado ao login da versão beta.`
                : 'Todos os usuários desta empresa voltam à versão de sempre e continuam de onde pararam. O que foi feito na versão beta continua nos dados.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={saving}
              onClick={(event) => {
                event.preventDefault()
                handleConfirm()
              }}
            >
              {turningOn ? 'Passar para o beta' : 'Voltar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
