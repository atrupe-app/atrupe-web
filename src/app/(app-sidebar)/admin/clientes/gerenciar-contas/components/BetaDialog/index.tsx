'use client'

// React
import { useState } from 'react'

// UI
import { toast } from 'sonner'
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
import { setBetaCompany } from '@/actions/betaChannel'

// Libs
import { BETA_APP_URL, STABLE_APP_URL, hostOf } from '@/config/channels'

// Third-party
import { useQueryClient } from '@tanstack/react-query'

interface Props {
  open: boolean
  setOpen: (value: boolean) => void
  companyId: string | null
  companyName?: string
  /** true liga o beta da empresa; false desliga. */
  turningOn: boolean
}

/**
 * A confirmação de ligar ou desligar o beta de uma empresa (plano de
 * 02/12/2026), no detalhe da conta e no menu da linha em Gerenciar contas.
 */
export function BetaDialog({
  open,
  setOpen,
  companyId,
  companyName,
  turningOn,
}: Props) {
  const queryClient = useQueryClient()
  const [saving, setSaving] = useState(false)
  const company = companyName || 'esta empresa'

  const handleConfirm = async () => {
    if (!companyId) return
    setSaving(true)
    try {
      const res = await setBetaCompany(companyId, turningOn)
      if (!res.success) {
        toast.error(res.message)
        return
      }
      toast.success(
        turningOn
          ? 'Beta ligado para a empresa.'
          : 'Beta desligado para a empresa.',
      )
      // O detalhe da conta e a lista leem a chave: os dois releem.
      await queryClient.invalidateQueries({ queryKey: ['beta-channel'] })
    } finally {
      setSaving(false)
      setOpen(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {turningOn
              ? `Passar ${company} para a versão nova?`
              : `Voltar ${company} para a versão atual?`}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {turningOn
              ? `A empresa passa para a versão nova do Atrupe, com os novos recursos e melhorias e os mesmos dados. Todos os usuários dela entram por ${hostOf(BETA_APP_URL)}, e quem estiver com o sistema aberto é levado ao login do beta em até 15 segundos.`
              : `Todos os usuários da empresa voltam a entrar pela versão atual, por ${hostOf(STABLE_APP_URL)} e continuam de onde pararam. O que foi feito na versão nova continua nos dados.`}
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
            {turningOn ? 'Passar para a versão nova' : 'Voltar para a atual'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
