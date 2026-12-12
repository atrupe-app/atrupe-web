'use client'

// O bloqueio da empresa por atividade suspeita (seguranca.md, SEG-4,
// 02/12/2026; da empresa inteira desde 12/12/2026), com o motivo. Só o
// administrador da conta vê; quem desbloqueia é o Super Admin do Atrupe.

import { useQuery } from '@tanstack/react-query'
import { IconShieldLock } from '@tabler/icons-react'

import { Icon } from '@/components/ui/icon'
import { fetchCompanyAccessBlocks } from '@/actions/accessGuard'
import { formatToLocaleDateTime } from '@/lib/formatDate'

export function AccessBlocksNotice() {
  const { data } = useQuery({
    queryKey: ['company-access-blocks'],
    queryFn: fetchCompanyAccessBlocks,
    staleTime: 60_000,
  })
  const blocks = data?.success ? data.data : []
  if (!blocks.length) return null

  return (
    <div
      role="alert"
      className="flex gap-3 rounded-lg border border-error-300 bg-error-50 px-4 py-3 text-sm text-error-700"
    >
      <Icon icon={IconShieldLock} size="md" className="mt-0.5 shrink-0" />
      <div className="space-y-1">
        <p className="font-semibold">Acesso bloqueado por atividade suspeita</p>
        <ul className="space-y-1">
          {blocks.map((block) => (
            <li key={block.id}>
              {block.userId
                ? (block.userName ?? 'Um usuário')
                : 'A empresa inteira'}
              {!block.userId && block.userName ? (
                <>, pelo uso de {block.userName}</>
              ) : null}
              , em {formatToLocaleDateTime(block.createdAt)}:{' '}
              {block.signalLabel} ({block.detail}).
            </li>
          ))}
        </ul>
        <p>
          Só o suporte do Atrupe desbloqueia. Fale com a gente pelo WhatsApp do
          suporte e explique o que aconteceu. Se acontecer de novo, o bloqueio é
          definitivo.
        </p>
      </div>
    </div>
  )
}
