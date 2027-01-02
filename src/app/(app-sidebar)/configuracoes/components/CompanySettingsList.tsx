'use client'

// Next Imports
import { HelpButton } from '@/components/common/HelpButton'
import Link from 'next/link'

// UI component Imports
import { Button } from '@/components/ui/button'
import { FeaturedIcon } from '@/components/ui/featured-icon'

// Icon Imports
import { IconArrowRight } from '@tabler/icons-react'

// Type Imports
import type { IconProps } from '@tabler/icons-react'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { PermissionGate } from '@/components/common/PermissionGate'
import { DEMO_DATA } from '@/lib/demo'
import type { SettingStatus } from './useSettingStatus'

export type CompanySettingsType = {
  category?: string
  items: {
    title: string
    icon?: React.ElementType<IconProps>
    iconImage?: JSX.Element
    description: string
    link?: string
    cta?: JSX.Element
    showPrimaryElement?: boolean
    isInactive?: boolean
    permission?: string | string[]
    // O estado do item: quanto já está cadastrado ou se falta configurar
    status?: SettingStatus
    // Um micrográfico do que o item guarda (uso da cota, cores dos setores)
    visual?: React.ReactNode
    // Marcação temporária da revisão (src/consts/revisao.ts)
    // Leva a uma tela de demonstração (dados de exemplo): o cartão só
    // aparece com a flag (src/lib/demo.ts)
    demo?: boolean
  }[]
}

export function CompanySettingsList({
  settings,
}: {
  settings: CompanySettingsType[]
}) {
  // Cartão que leva a tela de demonstração só aparece com a flag
  const visibleSettings = settings.map((setting) => ({
    ...setting,
    items: setting.items.filter((item) => DEMO_DATA || !item.demo),
  }))

  // Modelo de página "hub": uma lista de linhas, na ordem em que as telas se
  // configuram (cada passo depende do anterior), com o ícone, o nome, o estado
  // e o que se configura ali, e o botão à direita
  return (
    <div className="space-y-8">
      {visibleSettings.map((setting, index) => (
        <div key={index} className="space-y-4">
          {setting.category ? (
            <div className="flex items-center justify-between gap-4">
              <h1 className="type-page-title">{setting.category}</h1>
              {index === 0 ? <HelpButton /> : null}
            </div>
          ) : null}
          <div className="space-y-4">
            {setting.items.map((item, itemIndex) => (
              <PermissionGate
                key={itemIndex}
                requireAll
                permissions={
                  item.permission
                    ? Array.isArray(item.permission)
                      ? item.permission
                      : [item.permission]
                    : []
                }
              >
                <div
                  className={cn(
                    'flex flex-col items-start justify-between gap-4 rounded-lg border border-gray-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:px-6',
                    item.isInactive && '!bg-gray-200',
                  )}
                >
                  <div
                    className={cn(
                      'flex w-full items-start gap-3 sm:w-auto sm:items-center sm:gap-4',
                      item?.isInactive && 'opacity-50',
                    )}
                  >
                    {item?.iconImage || null}
                    {item?.icon && (
                      <FeaturedIcon tone="neutral" Icon={item.icon} />
                    )}
                    <div className="w-full space-y-1 sm:w-auto">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="type-card-title">{item.title}</p>
                        {item.status && (
                          <Badge
                            status
                            variant={
                              item.status.tone === 'ok'
                                ? 'successLight'
                                : 'warningLight'
                            }
                          >
                            {item.status.label}
                          </Badge>
                        )}
                        {item.showPrimaryElement && (
                          <Badge variant="light">Principal</Badge>
                        )}
                        {item.isInactive && (
                          <Badge variant="neutral">Inativo</Badge>
                        )}
                      </div>
                      <p className="text-sm text-gray">{item.description}</p>
                      {item.visual ? (
                        <div className="pt-2">{item.visual}</div>
                      ) : null}
                    </div>
                  </div>
                  <div className="w-full shrink-0 sm:w-auto [&_button]:w-full sm:[&_button]:w-auto">
                    {item.link ? (
                      // Botão secundário: o hub leva a uma tela, e a ação de
                      // destaque fica dentro dela
                      <Button
                        asChild
                        type="button"
                        variant="neutralOutline"
                        RightIcon={IconArrowRight}
                        className="w-full sm:w-auto"
                      >
                        {/* O link costuma ser relativo a /configuracoes, mas
                            alguns itens apontam para telas fora dela (Base de
                            custos, Precificação): aí vem com a barra na frente */}
                        <Link
                          href={
                            item.link.startsWith('/')
                              ? item.link
                              : `/configuracoes/${item.link}`
                          }
                        >
                          Configurar
                        </Link>
                      </Button>
                    ) : null}
                    {item.cta || null}
                  </div>
                </div>
              </PermissionGate>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
