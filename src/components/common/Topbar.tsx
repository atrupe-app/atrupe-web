'use client'

// React
import { useEffect, useState, type ReactNode } from 'react'

// Next
import Link from 'next/link'

// UI
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

// Icon
import { IconArrowLeft, IconShieldCheck } from '@tabler/icons-react'
import { ICON_SIZE } from '@/components/ui/icon'

// Type
import { BadgeType } from '@/types/coreTypes'
import { cn } from '@/lib/utils'
import { Skeleton } from '../ui/skeleton'

// Components
import { HelpButton } from './HelpButton'
import { ReleaseNotesBell } from './ReleaseNotes/ReleaseNotesBell'

// Hooks
import { useHelpData } from '@/hooks/queries/useHelpData'

// Revisão (temporário)

export type TabNavType = {
  value: string
  tab: string
  label: string
  count?: number
}

interface Props {
  title: string
  tabs?: TabNavType[]
  activeTab?: string
  paramName?: string
  primaryCta?: JSX.Element
  secondaryCta?: JSX.Element
  // Atalho só com o ícone, ao lado do sino: para o que a tela oferece mas
  // não deve ficar à vista com o nome escrito (30/12/2026)
  iconCta?: ReactNode
  label?: string
  previousPage?: string
  badge?: BadgeType
  // Selos ao lado do status, como o da venda rápida. Diferencia a tela sem
  // mudar a diagramação, que a faixa do `label` muda (11/11/2026)
  tags?: ReactNode
  supportText?: string
  classNames?: { title?: string }
  // Marcação temporária da revisão: 'new' pinta o título de azul,
  // 'todo' de vermelho. Sai junto com src/consts/revisao.ts
  // Contadores das abas ainda carregando: reserva o lugar do número
  countsLoading?: boolean
}

export function Topbar({
  tabs,
  title,
  primaryCta,
  secondaryCta,
  iconCta,
  label,
  activeTab = 'todos',
  paramName = 'status',
  previousPage,
  badge,
  tags,
  supportText,
  classNames,
  countsLoading,
}: Props) {
  const { helpData } = useHelpData()
  const hasHelpContent =
    helpData && (helpData.video || (helpData.files?.length ?? 0) > 0)

  // Aba marcada no clique, antes de a página nova chegar
  // (design/openspec/changes/archive/2026-10-07-microinteracoes, Decisão 5)
  const [selectedTab, setSelectedTab] = useState(activeTab)
  useEffect(() => {
    setSelectedTab(activeTab)
  }, [activeTab])

  return (
    // pb-2: um respiro antes do conteúdo
    <div className="space-y-3 pb-2">
      <div
        className={cn(
          // A faixa tem a altura dos botões da direita (32 px): o título não
          // empurra o conteúdo para baixo. O rótulo (Super Admin) é um selo
          // ao lado do título, no padrão do redesenho, e não uma faixa
          // colorida (12/12/2026)
          'flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg lg:flex-nowrap min-h-8',
        )}
      >
        {/* A seta acompanha a primeira linha: no celular o título, o status
            e o cliente quebram em linhas e a seta ficava no meio do bloco */}
        <div className="flex min-w-0 items-center gap-2 max-sm:items-start lg:flex-1">
          {previousPage ? (
            <Button
              asChild
              type="button"
              size="icon"
              variant="neutralLight"
              className="bg-transparent"
            >
              <Link href={previousPage} aria-label="Voltar">
                <IconArrowLeft aria-hidden size={ICON_SIZE.md} />
              </Link>
            </Button>
          ) : null}
          <div className="min-w-0 lg:flex-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 lg:flex-nowrap">
              {title ? (
                <h1
                  className={cn('type-page-title', classNames?.title)}
                  title={typeof title === 'string' ? title : undefined}
                >
                  {title}
                </h1>
              ) : (
                <Skeleton className="h-8 w-56" />
              )}
              {label ? (
                <Badge variant="light" className="shrink-0">
                  <IconShieldCheck aria-hidden size={ICON_SIZE.sm} />
                  {label}
                </Badge>
              ) : null}
              {badge ? (
                <Badge
                  status
                  variant={badge.variant || 'default'}
                  className="shrink-0"
                >
                  {badge.text || '-'}
                </Badge>
              ) : null}
              {tags || null}
            </div>
            {supportText ? (
              <p className="type-page-subtitle truncate">{supportText}</p>
            ) : null}
          </div>
        </div>
        {/* No celular os botões ocupam a linha e o principal estica: se ele
            descer de linha, vira um botão largo e não fica solto pela metade */}
        <div
          className={cn(
            'flex flex-wrap items-center gap-3',
            !label && 'max-sm:w-full',
            primaryCta && !label && 'max-sm:[&>*:last-child]:grow',
          )}
        >
          {hasHelpContent && !label ? <HelpButton data={helpData} /> : null}
          {secondaryCta || null}
          {primaryCta || null}
          {iconCta || null}
          {/* As novidades do sistema (19/11/2026), no topo de toda tela */}
          {!label ? <ReleaseNotesBell /> : null}
        </div>
      </div>
      {tabs?.length ? (
        <Tabs value={selectedTab} variant="pill" className="overflow-x-auto">
          <TabsList>
            {tabs.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.tab} asChild>
                <Link
                  href={`?${paramName}=${tab.tab}`}
                  onClick={(event) => {
                    if (
                      !event.metaKey &&
                      !event.ctrlKey &&
                      !event.shiftKey &&
                      !event.altKey
                    ) {
                      setSelectedTab(tab.tab)
                    }
                  }}
                >
                  <span>{tab.label}</span>
                  {countsLoading ? (
                    <Skeleton className="ml-2 h-5 w-6 rounded-full" />
                  ) : tab?.count && tab?.count > 0 ? (
                    <Badge
                      variant={
                        selectedTab === tab.tab ? 'light' : 'neutralLight'
                      }
                      className="ml-2 font-semibold animate-in fade-in-0 duration-fast"
                    >
                      {tab.count}
                    </Badge>
                  ) : null}
                </Link>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      ) : null}
    </div>
  )
}
