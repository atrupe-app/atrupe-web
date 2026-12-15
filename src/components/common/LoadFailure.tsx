'use client'

import Link from 'next/link'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Topbar } from '@/components/common/Topbar'

interface Props {
  /** O título da tela, no topo (ex.: "Orçamento") */
  title: string
  /** O que não abriu (ex.: "Não foi possível abrir este orçamento") */
  heading: string
  /** O motivo que a API deu; sem ele, o texto padrão */
  reason?: string
  /** Para onde o botão de voltar leva */
  backHref: string
  backLabel: string
}

/**
 * A tela de um registro que a API recusou abrir (sem permissão, de outro
 * vendedor, não encontrado): diz o motivo que veio do servidor. Antes a tela
 * chamava `notFound()` no navegador e caía em "Application error", sem
 * motivo nenhum (Maicol, 15/12/2026).
 */
export function LoadFailure({
  title,
  heading,
  reason,
  backHref,
  backLabel,
}: Props) {
  return (
    <div className="space-y-3">
      <Topbar title={title} previousPage={backHref} />
      <Card className="w-full">
        <EmptyState
          iconType="error"
          title={heading}
          description={
            reason ||
            'O registro não foi encontrado ou você não tem acesso a ele.'
          }
          action={
            <Button asChild type="button" variant="neutralOutline">
              <Link href={backHref}>{backLabel}</Link>
            </Button>
          }
        />
      </Card>
    </div>
  )
}

/** O erro de leitura que carrega o motivo da API até a tela. */
export async function readOrThrow<T>(
  result: Promise<{ success: boolean; message?: string; data?: T }>,
): Promise<T> {
  const res = await result
  if (!res?.success || !res.data) {
    throw new Error(res?.success ? '' : res?.message || '')
  }
  return res.data
}
