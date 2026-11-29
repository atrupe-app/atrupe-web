'use client'

// O botão que leva a pessoa ao painel de atendimento já logada. A aba nova abre no clique (antes da
// espera), para o navegador não bloquear; o link de entrada chega em seguida e vale uma vez só.

import { useSession } from 'next-auth/react'
import { useState } from 'react'

import { supportApi } from '@/lib/atendimento-kit/ui/client.mjs'
import { Button, Text } from './primitives'

const api = supportApi()

// O login que a equipe divide. Quem entra com ele aparece no painel com o
// nome dele, não com o próprio (Maicol, 29/11/2026: só a marca, discreta)
const USUARIO_COMPARTILHADO = 'sistema@atrupe.com.br'

export function AtendimentoBotao({
  modo = 'nova-aba',
  rotulo = 'Atendimento',
}: {
  modo?: 'nova-aba' | 'mesma-aba'
  rotulo?: string
}) {
  const [erro, setErro] = useState<string | null>(null)
  const [abrindo, setAbrindo] = useState(false)
  const { data: session } = useSession()
  const compartilhado =
    session?.user?.email?.toLowerCase() === USUARIO_COMPARTILHADO

  async function abrir() {
    setErro(null)
    setAbrindo(true)
    const janela = modo === 'nova-aba' ? window.open('', '_blank') : null
    try {
      const { url } = await api.enter()
      if (janela) janela.location.href = url
      else window.location.assign(url)
    } catch (error) {
      janela?.close()
      setErro((error as Error).message)
    } finally {
      setAbrindo(false)
    }
  }

  return (
    <>
      <Button onClick={abrir} disabled={abrindo}>
        {abrindo ? 'Abrindo...' : rotulo}
      </Button>
      {compartilhado ? (
        <span className="ml-3 text-xs text-gray-500">
          Usuário compartilhado
        </span>
      ) : null}
      {erro ? <Text tone="danger">{erro}</Text> : null}
    </>
  )
}
