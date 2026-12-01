'use client'

import Link from 'next/link'
import { useSession } from 'next-auth/react'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { IconComponent } from '@/components/common/Icon'
import { useNavItemAccess } from '@/components/layout/useNavItemAccess'

import { getMainNavigation } from '@/consts/nav'
import { getFirstAndLastName } from '@/lib/utils'

import { IconChevronRight } from '@tabler/icons-react'
import { ICON_SIZE } from '@/components/ui/icon'

/**
 * A entrada de quem não tem nenhum bloco do painel marcado (Maicol,
 * 01/12/2026): em vez de uma tela vazia, os atalhos das telas que a pessoa
 * pode abrir, pela mesma regra do menu lateral. Serve também para a empresa
 * que prefere não mostrar número nenhum na entrada.
 */
export function Shortcuts() {
  const { data: session } = useSession()
  const canSee = useNavItemAccess()
  if (!session?.user) return null

  // Os grupos do menu com o que a pessoa vê; o próprio painel fica de fora
  const groups = getMainNavigation(session.user)
    .filter((group) => !group.path?.startsWith('/dashboard'))
    .map((group) => ({
      title: group.title,
      items: (group.children ?? [group]).filter(
        (item) => !!item.path && canSee(item),
      ),
      visible: canSee(group),
    }))
    .filter((group) => group.visible && group.items.length > 0)

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-6">
          <h2 className="type-card-title">
            Olá, {getFirstAndLastName(session.user.name || '')}
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            {groups.length ? (
              <>Escolha por onde começar.</>
            ) : (
              <>
                O seu cargo ainda não tem nenhuma tela liberada. Fale com o
                administrador da empresa.
              </>
            )}
          </p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {groups.map((group) => (
          <Card key={group.title}>
            <CardHeader>
              <CardTitle>{group.title}</CardTitle>
            </CardHeader>
            <CardContent className="p-3 pt-0">
              <ul>
                {group.items.map((item) => (
                  <li key={`${item.path}${item.query ?? ''}`}>
                    <Link
                      href={`${item.path}${item.query ?? ''}`}
                      className="flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <IconComponent
                          icon={item.icon}
                          size="md"
                          className="shrink-0 text-gray-600"
                        />
                        <span className="truncate">{item.title}</span>
                      </span>
                      <IconChevronRight
                        size={ICON_SIZE.sm}
                        className="shrink-0 text-gray"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
