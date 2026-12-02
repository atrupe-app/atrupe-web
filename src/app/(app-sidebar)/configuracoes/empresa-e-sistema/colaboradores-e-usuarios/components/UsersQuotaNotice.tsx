'use client'

// Next
import Link from 'next/link'
import { useSession } from 'next-auth/react'

// Icons
import { IconUsers } from '@tabler/icons-react'
import { Icon } from '@/components/ui/icon'

// Lib
import { SUBSCRIPTION_PAGE } from '@/config/routes'
import { ASK_PRINCIPAL_ADMIN, isUsersQuotaFull } from '@/lib/plans/planAccess'
import { cn } from '@/lib/utils'
import { MeterBar } from '@/components/common/charts/micro'

// Types
import type { UsersQuotaType } from '@/types/settings/employee'

/**
 * Quantos usuários têm acesso e quantos o plano permite, já com os usuários
 * adicionais (contrato da camada de planos, §5). Na cota, o aviso diz por
 * que "Novo usuário" está desabilitado e, para o titular, leva aos planos.
 */
export function UsersQuotaNotice({ quota }: { quota: UsersQuotaType }) {
  const { data: session } = useSession()
  const isOwner = !!session?.company?.isOwner
  const full = isUsersQuotaFull(quota)

  const limitLabel =
    quota.limit === -1
      ? ' (ilimitado)'
      : quota.limit === null
        ? ''
        : ` de ${quota.limit}`

  return (
    <div
      role="status"
      className={cn(
        'flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-4 py-3 text-sm',
        full ? 'border-warning-200 bg-warning-50' : 'border-gray-200 bg-white',
      )}
    >
      <Icon
        icon={IconUsers}
        size="sm"
        className={full ? 'text-warning-600' : 'text-gray-500'}
      />
      <span className="text-gray-700">
        Usuários com acesso:{' '}
        <span className="font-semibold text-gray-900 tabular-nums">
          {quota.used}
          {limitLabel}
        </span>
      </span>
      <Seats quota={quota} full={full} />
      {full ? (
        <span className="text-warning-700">
          Limite do plano atingido.{isOwner ? '' : ` ${ASK_PRINCIPAL_ADMIN}`}
        </span>
      ) : null}
      {full && isOwner ? (
        <Link
          href={SUBSCRIPTION_PAGE}
          className="font-semibold text-brand-700 hover:underline"
        >
          Ver planos
        </Link>
      ) : null}
    </div>
  )
}

// As vagas do plano em forma (26/11/2026): um quadrado por vaga, cheio para
// cada usuário com acesso, até 30 vagas; acima disso, a barra. Sem limite,
// nada (o número já diz tudo)
function Seats({ quota, full }: { quota: UsersQuotaType; full: boolean }) {
  const limit = quota.limit
  if (limit === null || limit === -1 || limit <= 0) return null
  const label = `${quota.used} de ${limit} vagas do plano em uso`
  if (limit > 30) {
    return (
      <MeterBar
        value={quota.used}
        max={limit}
        tone={full ? 'warning' : 'brand'}
        label={label}
        className="w-32"
      />
    )
  }
  return (
    <span role="img" aria-label={label} className="flex flex-wrap gap-1">
      {Array.from({ length: limit }, (_, index) => (
        <span
          key={index}
          className={cn(
            'size-2.5 rounded-sm',
            index < quota.used
              ? full
                ? 'bg-warning-500'
                : 'bg-brand-500'
              : 'border border-gray-300 bg-transparent',
          )}
        />
      ))}
    </span>
  )
}
