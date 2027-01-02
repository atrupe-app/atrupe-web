'use client'

// React
import Link from 'next/link'
import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'

// UI
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from '@/components/ui/tooltip'
import {
  Accordion,
  AccordionItem,
  AccordionContent,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'

// Components
import { Avatar } from '../AvatarComponent'
import { UserDropdown } from './UserDropdown'
import { BetaTag } from '@/components/common/BetaTag'

// Assets
import favicon from '@public/logo/logo.png'
import logo from '@public/logo/logo-text.png'
import logoLight from '@public/logo/logo-text-light.png'

// Libs
import { cn, getFirstAndLastName } from '@/lib/utils'
import { IS_BETA_APP } from '@/config/channels'
import { planAllowsUsers } from '@/lib/plans/planAccess'
import { DEMO_DATA } from '@/lib/demo'
import { navPermissionAllowed, openNavGroupPath } from './navAccess'
import { useQuickSaleEnabled } from '@/hooks/queries/useQuickSaleEnabled'

// Consts
import { HOME_PAGE, SYSTEM_HOME_PAGE } from '@/middleware'
import { getMainNavigation, userRoleObj } from '@/consts/nav'

// Third-party
import { setCookie } from 'cookies-next'

// Icons
import { IconComponent } from '../common/Icon'
import { GlobalSearch } from './GlobalSearch'
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react'
import { DuoIcon } from '@/components/ui/duo-icon'
import { NAV_DUO_ICONS } from './nav-duo-icons'
import { Icon } from '@/components/ui/icon'

// Types
import type { Session } from 'next-auth'
import type { MainNavigationType, SecondaryNavigationType } from '@/consts/nav'
import { usePermissions } from '@/hooks/usePermissions'
import { useFollowUpSummary } from '@/hooks/queries/useFollowUp'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { FEATURES } from '@/consts/features'
import { useFiscalOnboardingStatus } from '@/hooks/useFiscalOnboardingStatus'
import { usePendingPath } from '@/hooks/usePendingPath'
import { useSession } from 'next-auth/react'

interface Props {
  defaultCollapsed: boolean
  session: Session
  secondaryNavigation?: SecondaryNavigationType
}

// Alvo do aria-controls do botão de recolher/expandir
const SIDEBAR_ID = 'menu-lateral'

// O subitem ativo é o de caminho mais específico que bate com a página: com
// "contém", /configuracoes/produtos/processos acendia Processos e Produtos ao
// mesmo tempo (crítica do sistema, 26/11/2026)
const pathMatches = (current: string, path?: string) =>
  !!path && (current === path || current.startsWith(`${path}/`))

const activeChildPath = (current: string, children?: { path?: string }[]) =>
  (children || [])
    .filter((child) => pathMatches(current, child.path))
    .sort((a, b) => (b.path?.length || 0) - (a.path?.length || 0))[0]?.path

export function SidebarComponent(props: Props) {
  const { defaultCollapsed, secondaryNavigation } = props

  const { data: currentSession } = useSession()
  const session = currentSession || props.session

  const pathname = usePathname()
  // Nas telas do gerenciador de produção (a inicial e a de cada setor), o menu encolhe sozinho para a
  // lista ganhar tela (Maicol, 27/12/2026): é o padrão sempre que a pessoa
  // entra no gerenciador; ela expande quando quiser e, ao sair, o menu volta
  // para como ela deixou
  const inManager = /^\/producao\/(setores|gerenciador)(\/|$)/.test(
    pathname || '',
  )
  const preferred = useRef(defaultCollapsed)
  const [collapsed, setCollapsed] = useState(defaultCollapsed || inManager)
  useEffect(() => {
    setCollapsed(inManager ? true : preferred.current)
  }, [inManager])
  const [secondaryNav] = useState<SecondaryNavigationType | undefined>(
    secondaryNavigation,
  )

  // Item ativo marcado no clique, antes de a página nova chegar
  const { currentPath, markPending } = usePendingPath()

  const user = session.user
  const userRole = user.role || 'USER'
  const userIsSystemAdmin = user.isSystemAdmin
  const companyLogo = session.company.logo as string
  // Versão do logo para o tema escuro: a da empresa, quando ela cadastrou;
  // sem logo da empresa, a da Atrupe com letras claras
  const darkLogo = companyLogo ? session.company.logoDark || '' : logoLight
  const companyFavicon = session.company.favicon as string
  // Recolhido, aparece a mesma marca do menu aberto: o favicon da empresa; sem
  // ele, o próprio logo dela (nunca o símbolo da Atrupe no lugar do logo dela)
  const collapsedMark = companyFavicon || companyLogo || favicon
  // O logo leva à página inicial, com o mesmo nome do título dela: Painel, ou
  // Dashboard no Super Admin (/admin)
  const homeLabel = userIsSystemAdmin ? 'Dashboard' : 'Painel'

  const mainNavigation = getMainNavigation(user)

  const { hasAnyPermission, hasAllPermissions } = usePermissions()
  const { hasFeature, hasAnyFeature, hasAllFeatures } = usePlanFeatures()
  // "Usar venda rápida" desligado em Configurações › Vendas tira o item
  const quickSaleEnabled = useQuickSaleEnabled()
  const {
    isPending,
    needsFix,
    needsSetup: isFiscalNeedsSetup,
  } = useFiscalOnboardingStatus()
  const isFiscalPending = isPending || needsFix

  // Checks if a subscription module (additional feature) is contracted by the company
  const hasContractedModule = (requiredModule?: string): boolean => {
    if (!requiredModule) return true
    return hasFeature(requiredModule)
  }

  // A regra de permissão do item, a mesma do menu do celular (navAccess)
  const checkPermission = (item: MainNavigationType) =>
    navPermissionAllowed(item, {
      isAdmin: session.user.isAdmin,
      grantedPermissions: session.user.permissions,
      hasAnyPermission,
      hasAllPermissions,
    })

  // Função que verifica se um item deve ser exibido baseado em permissões, features do plano e módulos contratados
  const checkItemAccess = (item: MainNavigationType): boolean => {
    // Tela de demonstração (dados de exemplo): só com a flag
    if (item.demo && !DEMO_DATA) return false

    if (item.path?.includes('novo=venda-rapida') && !quickSaleEnabled) {
      return false
    }

    // Primeiro verifica permissões
    if (!checkPermission(item)) {
      return false
    }

    // Verifica se o módulo contratado está disponível
    if (!hasContractedModule(item.requiredModule)) {
      return false
    }

    // Recurso do plano que o item exige (declarado em consts/nav.ts)
    if (
      item.requiredFeature &&
      !(item.requireAllFeatures ? hasAllFeatures : hasAnyFeature)(
        Array.isArray(item.requiredFeature)
          ? item.requiredFeature
          : [item.requiredFeature],
      )
    ) {
      return false
    }

    // A tela foi para outro lugar neste plano (Papéis em Materiais no PRO)
    if (item.hiddenWithFeature && hasFeature(item.hiddenWithFeature)) {
      return false
    }

    // Os gerenciadores do LITE (26/12/2026): onde a configuração completa de
    // "Produção" aparece (telas de demonstração, PRO e ELITE), ela toma o
    // lugar e este item some, para não haver dois "Produção" no menu. A
    // mesma regra está em useNavItemAccess
    if (
      item.path === '/configuracoes/gerenciadores-de-producao' &&
      DEMO_DATA &&
      (hasFeature('production_manager') || hasFeature('sector_board'))
    ) {
      return false
    }

    // Controle de Colaboradores e Usuários - baseado no limite de usuários
    // (-1 e a chave ausente são ilimitados; só o limite 0 esconde)
    if (item.path?.includes('/colaboradores-e-usuarios')) {
      return planAllowsUsers(session?.company?.plan?.limits)
    }

    // Outras verificações de features podem ser adicionadas aqui

    return true
  }

  // O contador de "para retomar" no menu Orçamentos (CRM-3, 27/10/2026):
  // contato até hoje ou proposta vencendo, no escopo do vendedor
  const canSeeQuotations = hasAnyPermission(['sale:quotation:view'])
  const { data: followUp } = useFollowUpSummary(
    canSeeQuotations && hasFeature(FEATURES.SALES.SALES_FOLLOW_UP),
  )
  const withCounter = <T extends { path?: string; counter?: number }>(
    item: T,
  ): T =>
    item.path === '/vendas/orcamentos' && followUp?.due
      ? { ...item, counter: followUp.due }
      : item

  // Filtra os itens de navegação baseado nas permissões e features do plano
  const filteredNavigation = mainNavigation
    .map((item) => ({
      ...withCounter(item),
      hasOriginalChildren: !!item.children,
      children: item.children
        ?.filter((child) => checkItemAccess(child))
        .map((child) => withCounter(child)),
    }))
    .filter(
      (item) =>
        checkItemAccess(item) &&
        (item.hasOriginalChildren ? (item.children?.length ?? 0) > 0 : true),
    )

  const handleCollapse = () => {
    setCollapsed((prev) => !prev)

    const sidebarCollapsed = !collapsed

    // Dentro do gerenciador a troca vale só para aquela tela
    if (inManager) return
    preferred.current = sidebarCollapsed

    setCookie('sidebarCollapsed', JSON.stringify(sidebarCollapsed), {
      path: '/',
      maxAge: 60 * 60 * 24 * 365, // 365 days
    })
  }

  return (
    <aside
      id={SIDEBAR_ID}
      className={cn(
        // O menu é uma camada à frente do gradiente: clara e translúcida, com
        // a diferença controlada por --menu-opacidade (globals.css)
        'app-glass relative z-[1] hidden lg:block transition-[min-width,max-width] ease-decelerate-mid duration-gentle text-nowrap overflow-hidden space-y-4',
        collapsed ? 'max-w-20 min-w-20' : 'max-w-[264px] min-w-[264px]',
      )}
    >
      <TooltipProvider>
        <div className="flex flex-col h-full">
          {/* Cabeçalho: o logo leva à página inicial e, ao lado dele, o botão
              de recolher/expandir (05/12/2026). O botão é só um chevron
              discreto no canto da faixa, sem tomar largura do logo */}
          <div className="border-b border-gray-200">
            <div
              className={cn(
                // Caixa e logo maiores (Maicol, 24/12/2026): logo de até
                // 168 × 48 px, com 20 px acima e abaixo
                'relative flex h-[88px] items-center transition-all ease-decelerate-mid duration-gentle',
                collapsed ? 'justify-center px-2' : 'justify-between px-4',
              )}
            >
              <Tooltip delayDuration={300}>
                <TooltipTrigger asChild>
                  <Link
                    href={userIsSystemAdmin ? SYSTEM_HOME_PAGE : HOME_PAGE}
                    aria-label={homeLabel}
                    // min-h e não h: com altura fixa, o h-full das imagens
                    // passaria a valer e logos mais altos cresceriam
                    className={cn(
                      'relative flex min-h-12 shrink-0 items-center rounded px-1 ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-1',
                      collapsed ? 'w-10' : 'min-w-16',
                    )}
                  >
                    {/* alt mantido: os scripts de references/whitelabel acham
                        os logos por ele; o nome do link vem do aria-label */}
                    <Image
                      src={companyLogo || logo}
                      alt="logo empresa"
                      aria-hidden
                      width={168}
                      height={41}
                      className={cn(
                        'min-w-[168px] max-h-12 h-full transition-all ease-decelerate-mid duration-gentle object-contain',
                        collapsed
                          ? 'pointer-events-none -ml-44 opacity-0'
                          : 'ml-0',
                        // No tema escuro troca para a versão de letras claras
                        // (da empresa ou da Atrupe), quando ela existe
                        !!darkLogo && 'dark:hidden',
                      )}
                    />
                    {!!darkLogo && (
                      <Image
                        src={darkLogo}
                        alt="logo empresa"
                        aria-hidden
                        width={168}
                        height={41}
                        className={cn(
                          'hidden dark:block min-w-[168px] max-h-12 h-full transition-all ease-decelerate-mid duration-gentle object-contain',
                          collapsed
                            ? 'pointer-events-none -ml-44 opacity-0'
                            : 'ml-0',
                        )}
                      />
                    )}
                    <Image
                      src={collapsedMark}
                      alt="logo empresa"
                      aria-hidden
                      width={32}
                      height={32}
                      className={cn(
                        'absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 min-w-[32px] max-h-9 h-8 object-contain transition-opacity ease-decelerate-mid duration-gentle',
                        collapsed
                          ? 'opacity-100'
                          : 'pointer-events-none opacity-0',
                      )}
                    />
                    {/* No beta, a etiqueta no canto do logo; recolhido, no
                        canto do símbolo (o link é a âncora nos dois) */}
                    {IS_BETA_APP && (
                      <BetaTag className={collapsed ? '-right-1 -top-1' : ''} />
                    )}
                  </Link>
                </TooltipTrigger>
                <TooltipContent
                  side="right"
                  sideOffset={12}
                  hidden={!collapsed}
                >
                  <p>{homeLabel}</p>
                </TooltipContent>
              </Tooltip>
              {/* Só um chevron, discreto e por cima do cabeçalho (absoluto): não
                  ocupa largura, então o logo e o símbolo ficam onde estão nos
                  dois estados e o menu não muda de largura por causa dele */}
              <Tooltip delayDuration={300}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={handleCollapse}
                    aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'}
                    aria-expanded={!collapsed}
                    aria-controls={SIDEBAR_ID}
                    className={cn(
                      'absolute top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-900 focus-visible:ring-offset-1',
                      collapsed ? 'right-1' : 'right-4',
                    )}
                  >
                    <Icon
                      icon={collapsed ? IconChevronRight : IconChevronLeft}
                      size="sm"
                    />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right" sideOffset={12}>
                  <p>{collapsed ? 'Expandir menu' : 'Recolher menu'}</p>
                </TooltipContent>
              </Tooltip>
            </div>
          </div>

          {/* Busca global (⌘K) logo abaixo do logo (26/11/2026) */}
          <div className={cn('pt-3', collapsed ? 'px-3' : 'px-4')}>
            <GlobalSearch items={filteredNavigation} collapsed={collapsed} />
          </div>

          {/* Main navigation */}
          {/* O Radix põe o conteúdo numa tabela que cresce até a linha mais
              larga. Recolhido, o texto invisível das linhas (opacity-0) ainda
              ocupa espaço, e os tooltips se ancoravam na borda da linha, a
              170 px do ícone. Em bloco, o conteúdo tem a largura do menu */}
          <ScrollArea className="flex-1 [&_[data-radix-scroll-area-viewport]>div]:!block">
            <nav
              className="overflow-hidden pt-3 text-nowrap"
              hidden={!!secondaryNav}
            >
              <Accordion
                type="single"
                collapsible
                className="w-full px-4"
                defaultValue={openNavGroupPath(filteredNavigation, pathname)}
              >
                {filteredNavigation.map((item, index) => {
                  const hasChildren = item.hasOriginalChildren

                  if (!hasChildren) {
                    return (
                      <div
                        key={index}
                        className={cn(
                          'py-1',
                          !collapsed && 'border-b border-gray-200',
                        )}
                      >
                        <Tooltip delayDuration={300}>
                          <TooltipTrigger asChild>
                            <Link
                              href={`${item?.path}${item?.query || ''}` || '#'}
                              data-selected={currentPath.includes(
                                `${item?.path}`,
                              )}
                              onClick={markPending(item?.path)}
                              className={cn(
                                'nav-item flex flex-1 h-11 items-center justify-between font-semibold hover:no-underline',
                              )}
                            >
                              <div
                                className={cn(
                                  'flex items-center transition-all ease-decelerate-mid duration-gentle',
                                  collapsed ? 'gap-10 px-3.5' : 'gap-3 px-2',
                                )}
                              >
                                <ModuleIcon item={item} />
                                <span
                                  className={cn(
                                    'text-sm text-gray-900 transition-all ease-decelerate-mid duration-gentle',
                                    collapsed && 'opacity-0',
                                  )}
                                >
                                  {item?.title}
                                </span>
                              </div>
                              {item?.requiredModule === 'nota_fiscal' &&
                              (isFiscalPending || isFiscalNeedsSetup) ? (
                                <Badge
                                  variant={
                                    isFiscalPending
                                      ? 'warningLight'
                                      : 'neutralLight'
                                  }
                                  className={cn(
                                    'text-xs px-1.5 py-0.5 transition-all ease-decelerate-mid duration-gentle mr-2',
                                    collapsed && 'opacity-0',
                                  )}
                                >
                                  {isFiscalPending ? 'Pendente' : 'Configurar'}
                                </Badge>
                              ) : item?.counter ? (
                                <Badge
                                  variant="light"
                                  className={cn(
                                    'transition-all ease-decelerate-mid duration-gentle mr-2',
                                    collapsed && 'opacity-0',
                                  )}
                                >
                                  {item?.counter}
                                </Badge>
                              ) : null}
                            </Link>
                          </TooltipTrigger>
                          <TooltipContent
                            side="right"
                            sideOffset={12}
                            hidden={!collapsed}
                          >
                            <p>{item?.title}</p>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                    )
                  }

                  // Verifica se há pelo menos um item filho com permissão
                  const hasPermittedChildren = item.children?.some((child) =>
                    checkItemAccess(child),
                  )

                  // Se não houver itens filhos com permissão, não renderiza o item
                  if (!hasPermittedChildren) return null

                  return (
                    <Tooltip key={index} delayDuration={300}>
                      <AccordionItem
                        value={`${item?.path}`}
                        className={cn(
                          'mt-0 py-1',
                          collapsed ? 'border-0' : 'border-b border-gray-200',
                        )}
                      >
                        {/* Módulo como o Nav do Fluent 2: ícone duotone,
                            texto em semibold, chevron cinza à direita e uma
                            linha fina entre os módulos (26/11/2026) */}
                        <AccordionTrigger
                          asHeading={false}
                          className={cn(
                            'nav-item h-11 py-0 mr-0 [&>svg]:text-gray-500',
                            collapsed ? 'min-w-0 overflow-hidden' : 'px-2',
                          )}
                        >
                          <TooltipTrigger asChild>
                            <div
                              className={cn(
                                'flex items-center transition-all ease-decelerate-mid duration-gentle',
                                collapsed ? 'w-full gap-10 px-3.5' : 'gap-3',
                              )}
                            >
                              <ModuleIcon item={item} />
                              <span
                                className={cn(
                                  'text-gray-900 text-sm font-semibold transition-all ease-decelerate-mid duration-gentle',
                                  collapsed && 'opacity-0',
                                )}
                              >
                                {item?.title}
                              </span>
                            </div>
                          </TooltipTrigger>
                        </AccordionTrigger>
                        <TooltipContent
                          side="right"
                          sideOffset={12}
                          hidden={!collapsed}
                        >
                          <p>{item?.title}</p>
                        </TooltipContent>
                        <AccordionContent className="pt-1">
                          {/* Aberto: subitens recuados até o texto do módulo
                              (ícone de 20 px + 12 px), sem ícone. Recolhido:
                              os ícones dos subitens ficam na mesma coluna do
                              módulo, com uma linha fina à esquerda marcando
                              que são filhos dele */}
                          <ul
                            className={cn(
                              'space-y-0.5 transition-all ease-decelerate-mid duration-gentle',
                              collapsed
                                ? 'relative before:absolute before:left-2 before:top-1 before:bottom-1 before:border-l before:border-gray-200'
                                : 'pl-8',
                            )}
                          >
                            {item?.children?.map((navChild, childIndex) => (
                              <li
                                key={childIndex}
                                className="flex items-center"
                              >
                                <Tooltip delayDuration={300}>
                                  <TooltipTrigger asChild>
                                    <Button
                                      asChild
                                      type="button"
                                      variant="none"
                                      className={cn(
                                        // Item do menu no padrão do Fluent 2: pílula da
                                        // marca no selecionado, véu neutro no hover
                                        'nav-item nav-child h-9 w-full justify-between font-normal',
                                        collapsed ? 'px-3.5' : 'px-2',
                                      )}
                                    >
                                      <Link
                                        data-selected={
                                          navChild?.path ===
                                          activeChildPath(
                                            currentPath,
                                            item?.children,
                                          )
                                        }
                                        href={
                                          `${navChild?.path}${navChild?.query || ''}` ||
                                          '#'
                                        }
                                        onClick={markPending(navChild?.path)}
                                      >
                                        <div className="flex items-center gap-4">
                                          {collapsed && (
                                            <IconComponent
                                              icon={navChild?.icon}
                                              size="md"
                                              className={cn(
                                                navChild?.path ===
                                                  activeChildPath(
                                                    currentPath,
                                                    item?.children,
                                                  )
                                                  ? 'text-brand'
                                                  : 'text-gray-500',
                                                navChild?.action
                                                  ? 'text-brand'
                                                  : '',
                                              )}
                                            />
                                          )}
                                          <span
                                            className={cn(
                                              'text-sm transition-all ease-decelerate-mid duration-gentle',
                                              collapsed
                                                ? 'ml-4 opacity-0'
                                                : 'mr-0',
                                              navChild?.action &&
                                                'font-semibold text-gray-600',
                                            )}
                                          >
                                            {navChild?.title}
                                          </span>
                                        </div>
                                        {navChild?.requiredModule ===
                                          'nota_fiscal' &&
                                        (isFiscalPending ||
                                          isFiscalNeedsSetup) ? (
                                          <Badge
                                            variant={
                                              isFiscalPending
                                                ? 'warningLight'
                                                : 'neutralLight'
                                            }
                                            className={cn(
                                              'text-xs px-1.5 py-0.5 transition-all ease-decelerate-mid duration-gentle',
                                              collapsed && 'opacity-0',
                                            )}
                                          >
                                            {isFiscalPending
                                              ? 'Pendente'
                                              : 'Configurar'}
                                          </Badge>
                                        ) : navChild?.counter ? (
                                          <Badge
                                            variant="light"
                                            className={cn(
                                              'transition-all ease-decelerate-mid duration-gentle',
                                              collapsed && 'opacity-0',
                                            )}
                                          >
                                            {navChild?.counter}
                                          </Badge>
                                        ) : null}
                                      </Link>
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent
                                    side="right"
                                    sideOffset={12}
                                    hidden={!collapsed}
                                  >
                                    <p>{navChild?.title}</p>
                                  </TooltipContent>
                                </Tooltip>
                              </li>
                            ))}
                          </ul>
                        </AccordionContent>
                      </AccordionItem>
                    </Tooltip>
                  )
                })}
              </Accordion>
            </nav>
          </ScrollArea>

          <div>
            {/* User info */}
            {/* O usuário fica no rodapé do menu, como no Fluent 2: o alto do
                menu é da navegação (26/11/2026) */}
            <div className="border-t border-gray-200">
              <div
                className={cn(
                  // 16 px acima e abaixo do usuário, como na lateral
                  'flex justify-between items-center gap-3 h-20 transition-all ease-decelerate-mid duration-gentle relative',
                  collapsed ? 'px-3' : 'px-5',
                  secondaryNav && 'hidden',
                )}
              >
                <div className="flex items-center gap-3">
                  <Avatar
                    url={session?.user?.avatar || ''}
                    name={session?.user?.name || ''}
                    size="sm"
                  />
                  <div
                    className={cn(
                      'transition-all ease-decelerate-mid duration-gentle',
                      collapsed ? 'ml-4 opacity-0' : 'ml-0',
                    )}
                  >
                    <p className="text-sm font-semibold text-gray-700">
                      {getFirstAndLastName(session?.user?.name || '')}
                    </p>
                    <p className="flex items-center gap-1.5 text-xs font-medium text-gray">
                      {userRoleObj[userRole] || userRole}
                      {/* O plano ao lado do cargo, como selo (antes numa
                          linha própria embaixo); só em desenvolvimento,
                          como antes */}
                      {process.env.NODE_ENV === 'development' &&
                        session.company.plan?.name && (
                          <span
                            title="Plano"
                            className="rounded-sm bg-fill-selected px-1.5 py-px text-xs font-semibold text-gray-700"
                          >
                            {session.company.plan?.name}
                          </span>
                        )}
                    </p>
                  </div>
                </div>
                <UserDropdown collapsed={collapsed} />
              </div>
            </div>
          </div>

          {/* WhatsApp Link */}
          {/* <div className="border-t p-4">
            <Button
              asChild
              type="button"
              variant="ghost"
              className={cn(
                'w-full h-12 justify-start transition-all ease-decelerate-mid duration-gentle hover:bg-green-50 hover:text-green-600',
                collapsed ? 'px-3.5' : 'px-2',
              )}
            >
              <a
                href="https://wa.me/554721229194"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4"
              >
                <IconComponent
                  icon={IconBrandWhatsapp}
                  className="w-6 h-6 text-green-600 flex-shrink-0"
                />
                <span
                  className={cn(
                    'text-sm font-medium transition-all ease-decelerate-mid duration-gentle',
                    collapsed ? 'ml-4 opacity-0' : 'mr-0',
                  )}
                >
                  Suporte WhatsApp
                </span>
              </a>
            </Button>
          </div> */}
        </div>

        {/* Secondary navigation */}
        {/* <nav
          className="overflow-hidden text-nowrap px-4"
          hidden={!secondaryNav}
        >
          <div className="flex items-center gap-2 mb-2">
            <Button asChild type="button" size="icon" variant="neutralGhost">
              <Link href={secondaryNav?.parentPath || ''}>
                <ArrowLeft size={18} />
              </Link>
            </Button>
            {!collapsed ? (
              <p className="text-sm font-semibold">{secondaryNav?.title}</p>
            ) : null}
          </div>
          <div className="flex flex-col gap-2">
            {secondaryNav?.items?.map((item, index) => {
              const spn = pathname?.split('/') || '' // split pathname
              const sip = item?.path?.split('/') || '' // split item path

              return (
                <Tooltip key={index} delayDuration={300}>
                  <TooltipTrigger asChild>
                    <Button
                      asChild
                      type="button"
                      className={cn(
                        'justify-between transition-all ease-decelerate-mid duration-gentle',
                        collapsed ? 'px-3.5' : 'mx-4',
                        spn[spn.length - 1] === sip[sip.length - 1] ||
                          spn[spn.length - 2] === sip[sip.length - 1]
                          ? 'text-brand-600 bg-brand-25 hover:bg-brand-25'
                          : 'text-gray',
                      )}
                      variant="neutralGhost"
                    >
                      <Link href={`${item?.path}`}>
                        <div className="flex items-center gap-4">
                          {item?.icon ? (
                            <IconComponent icon={item?.icon} />
                          ) : (
                            <Skeleton className="w-6 h-6" />
                          )}
                          {!collapsed ? (
                            <span className="text-xs font-semibold">
                              {item?.title}
                            </span>
                          ) : null}
                        </div>
                      </Link>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="right" hidden={!collapsed}>
                    <p>{item?.title}</p>
                  </TooltipContent>
                </Tooltip>
              )
            })}
          </div>
        </nav> */}
      </TooltipProvider>
    </aside>
  )
}

// Ícone do módulo: o duotone da categoria de navegação (nav-duo-icons.ts) e,
// para um módulo sem par no mapa, o ícone de traço do nav.ts
function ModuleIcon({ item }: { item: { path?: string; icon: unknown } }) {
  const duo = item.path ? NAV_DUO_ICONS[item.path] : undefined
  if (duo) return <DuoIcon icon={duo} size="md" />
  return (
    <IconComponent
      icon={item.icon as React.ComponentProps<typeof IconComponent>['icon']}
      size="md"
      className="text-gray-600"
    />
  )
}
