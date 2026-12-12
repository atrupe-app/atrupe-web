'use client'

// O aceite da atualização pelo administrador (04/12/2026, desenho novo em
// 09/12/2026). Enquanto a empresa não aceita, o administrador vê no topo a
// faixa "Atualização disponível", e a caixa de aceite abre sozinha na
// primeira tela de cada entrada. Quem não quer agora fecha a caixa e
// continua no endereço de sempre; a faixa fica e reabre a caixa. O aceite é
// da empresa: um administrador aceita e vale para todos. Com a entrada no
// beta, a empresa muda de endereço na hora, e quem aceitou vai direto ao
// login do beta. Os textos falam de "o beta" e de "o endereço de sempre",
// nunca de "versão nova" (pedido do usuário em 03/12/2026).

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { IS_BETA_APP } from '@/config/channels'
import {
  RELEASE_LIST_KEY,
  RELEASE_PENDING_KEY,
  RELEASE_SUMMARY_KEY,
  acceptRelease,
  usePendingRelease,
} from '@/hooks/queries/useReleaseNotes'

import { ReleaseAcceptanceDialog } from './ReleaseAcceptanceDialog'
import { ReleaseUpdateBanner } from './ReleaseUpdateBanner'

// Fechada nesta entrada: não abre sozinha até a próxima (o prefixo é o dos
// guardados da aba, apagados no logout; a aba nova é uma entrada nova)
const CLOSED_KEY = 'atrupe:guardado:aceite-fechado'

const closedNow = (id: string) => {
  try {
    return sessionStorage.getItem(CLOSED_KEY) === id
  } catch {
    return false
  }
}

export function ReleaseAcceptanceGate() {
  const { data: session } = useSession()
  const queryClient = useQueryClient()
  const isAdmin = !!session?.user?.isAdmin && !session?.user?.isSystemAdmin
  const { data: pending } = usePendingRelease(isAdmin)
  // A escolha do administrador nesta tela (abriu pela faixa ou fechou); sem
  // ela, a caixa abre sozinha se ainda não foi fechada nesta entrada
  const [choice, setChoice] = useState<{ id: string; open: boolean } | null>(
    null,
  )
  const [saving, setSaving] = useState(false)

  if (!pending) return null

  const open = choice?.id === pending.id ? choice.open : !closedNow(pending.id)
  // No endereço do beta a empresa já está lá (o Super Admin a ligou): o
  // aceite vale para o contrato e as novidades, sem trocar de endereço
  const entersBeta = !!pending.movesToNewVersion && !IS_BETA_APP

  const close = () => {
    try {
      sessionStorage.setItem(CLOSED_KEY, pending.id)
    } catch {
      // Sem sessionStorage, a caixa só não volta nesta página
    }
    setChoice({ id: pending.id, open: false })
  }

  const accept = async () => {
    setSaving(true)
    const res = await acceptRelease(pending.id)
    setSaving(false)
    if (!res.success) {
      toast.error(res.message || 'Não deu para registrar o aceite.')
      return
    }
    const moved = !!(res.data as { moved?: boolean } | undefined)?.moved
    if (moved && entersBeta) {
      // A empresa já está no beta: a sessão daqui sai e quem aceitou vai
      // direto ao login do beta, com o mesmo usuário e senha
      toast.success('Aceito. Agora sua empresa está no beta do Atrupe.')
      window.location.assign('/logout?versao=beta&aceite=1')
      return
    }
    if (entersBeta) {
      // O aceite ficou gravado, mas a empresa não entrou no beta (a API
      // registra o motivo); o suporte a liga pelo Super Admin
      toast.warning(
        'Aceite registrado. A entrada no beta não foi concluída agora: fale com o suporte para concluir.',
      )
    } else {
      toast.success('Atualização aceita')
    }
    queryClient.setQueryData(RELEASE_PENDING_KEY, null)
    queryClient.invalidateQueries({ queryKey: RELEASE_SUMMARY_KEY })
    queryClient.invalidateQueries({ queryKey: RELEASE_LIST_KEY })
    // O contrato aceito e o histórico da Assinatura passam a mostrar o aceite
    queryClient.invalidateQueries({ queryKey: ['accepted-contract'] })
    queryClient.invalidateQueries({ queryKey: ['contract-history'] })
  }

  return (
    <>
      <ReleaseUpdateBanner
        entersBeta={entersBeta}
        onOpen={() => setChoice({ id: pending.id, open: true })}
      />
      <ReleaseAcceptanceDialog
        pending={pending}
        open={open}
        entersBeta={entersBeta}
        saving={saving}
        onClose={close}
        onAccept={accept}
      />
    </>
  )
}
