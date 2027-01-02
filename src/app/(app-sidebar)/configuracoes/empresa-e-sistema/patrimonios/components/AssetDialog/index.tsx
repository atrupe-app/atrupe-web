'use client'

// O patrimônio num lugar só (28/10/2026, design.md §19 item 8): o lápis da
// lista abre esta janela, com o cadastro e a montagem do bem em abas. Antes
// eram duas entradas: o lápis editava parte do cadastro e a lupa abria uma
// página com o resto (custos, configurações, leituras), mais uma segunda
// janela de edição. Consulta ("usado em", depreciação) fica no cabeçalho e
// as ações do bem (vender, inativar) no rodapé, como no processo.

// React
import type { GroupMemberRef } from '../../group-affinity'
import { InconsistencyHint } from '../AssetHints'
import { InfoHint } from '@/components/common/InfoHint'
import { createContext, useContext, useEffect, useState } from 'react'

// UI
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { TooltipProvider } from '@/components/ui/tooltip'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Dialog,
  DialogBody,
  DialogTitle,
  DialogFooter,
  DialogHeader,
  DialogContent,
  DialogDescription,
} from '@/components/ui/dialog'

// Components
import { AssetForm, type AssetSaveHandle } from './AssetForm'
import { AssetLinksBlock } from './AssetLinks'
import { SetupModal } from './SetupModal'
import { CostsHint, CostsTab, SetupsHint, SetupsTab } from './AssetTabs'
import { SellAssetModal } from './SellAssetModal'
import { DuplicateAssetModal } from './DuplicateAssetModal'
import { AssetReadingsCard, ReadingsHint } from './AssetReadingsCard'
import { AssetPrintingTab } from './AssetPrintingTab'
import { PrintHint } from './AssetPrintTab'
import { AssetAccountSection, AssetUsageSection } from './AssetAccountSection'
import { PermissionGate } from '@/components/common/PermissionGate'

// Types
import type { AssetRecord, AssetUnit } from '../../types'

// Actions
import { getAsset, getAssetLinks, setAssetActive } from '@/actions/asset'
import { getItem } from '@/actions/_cruds'

// Hooks / Store / Consts
import { cn, formatCurrencyToBrl } from '@/lib/utils'
import { usePermissions } from '@/hooks/usePermissions'
import { useAlertDialog } from '@/store/useAlertDialog'
import {
  assetUnitShort,
  assetLifeStatusObj,
  assetRegisterTypeObj,
} from '@/consts/assets'

// Third-party
import { toast } from 'sonner'
import { useQuery, useQueryClient } from '@tanstack/react-query'

// Icons
import {
  IconBan,
  IconCopy,
  IconGauge,
  IconLink,
  IconListDetails,
  IconChevronDown,
  IconPrinter,
  IconReceipt,
  IconRestore,
  IconAdjustments,
  IconCircleCheck,
  IconCurrencyReal,
  IconBuildingWarehouse,
} from '@tabler/icons-react'
import { ICON_SIZE } from '@/components/ui/icon'

export type AssetTab =
  | 'asset'
  | 'other'
  | 'setups'
  | 'costs'
  | 'readings'
  | 'print'
  | 'account'
  | 'usage'

const EDIT = ['cost:base:edit']

interface Props {
  assetId: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
  // Depois de cadastrar, o bem detalhado reabre nas configurações
  initialTab?: AssetTab
  // O processo escolhido ao cadastrar a impressora gráfica
  printProcess?: 'quickPrint' | 'offset'
  // Abre outro bem nesta janela (o que acabou de ser duplicado)
  onOpenOther?: (assetId: string) => void
  sectors: { value: string; label: string }[]
  groups: {
    value: string
    label: string
    unit: AssetUnit
    sectorId: string | null
    // Quem já está no grupo e como trabalha: a afinidade (18/12/2026)
    members: GroupMemberRef[]
  }[]
}

// Onde o bem é usado, como consulta: os processos e, desde 18/12/2026, os
// produtos cuja composição usa o bem direto (antes a linha dizia "ainda não
// é usado" para a máquina que estava em vários produtos)
function UsedInLine({
  processes,
  products,
}: {
  processes: AssetRecord['processes']
  products: AssetRecord['products']
}) {
  const total = processes.length + products.length
  if (!total) return <span>Ainda não é usado em composições.</span>
  const parts = [
    processes.length === 1
      ? '1 processo'
      : processes.length
        ? `${processes.length} processos`
        : '',
    products.length === 1
      ? '1 produto'
      : products.length
        ? `${products.length} produtos`
        : '',
  ].filter(Boolean)
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="underline-offset-2 hover:text-brand-700 hover:underline"
        >
          {`Usado em ${parts.join(' e ')} · ver lista`}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[320px] space-y-2" align="start">
        <div className="flex items-center gap-1.5 text-xs text-gray">
          Sobre esta lista
          <InfoHint title="Onde o bem é usado">
            <p>Os processos e os produtos que usam este equipamento.</p>
            <p>
              Para inativar ou vender o equipamento, ele precisa sair dessas
              composições antes.
            </p>
          </InfoHint>
        </div>
        <ul className="max-h-[240px] space-y-1 overflow-y-auto">
          {processes.map((process) => (
            <li
              key={process.id}
              className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm text-gray-800"
            >
              <span>{process.name}</span>
              <Badge variant="neutralLight">
                {process.taskType || 'Processo'}
              </Badge>
            </li>
          ))}
          {products.map((product) => (
            <li
              key={product.id}
              className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm text-gray-800"
            >
              <span>{product.name}</span>
              <Badge variant="neutralLight">Produto</Badge>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  )
}

// Uma seção da tela do patrimônio: o título e o conteúdo, em cartão
// As seções em sanfona (Maicol, 23/12/2026): a janela é longa, e fechada
// cada seção vira uma linha. O conteúdo continua montado com a seção
// fechada, porque o resumo guarda o que ainda não foi salvo
const SectionsContext = createContext<{
  isOpen: (id: AssetTab) => boolean
  toggle: (id: AssetTab) => void
}>({ isOpen: () => true, toggle: () => {} })

function AssetSection({
  id,
  title,
  Icon,
  hint,
  action,
  children,
  className,
}: {
  className?: string
  // A explicação da seção, ao lado do título
  hint?: React.ReactNode
  // O botão da seção, só com ela aberta
  action?: React.ReactNode
  id: AssetTab
  title: string
  Icon: typeof IconGauge
  children: React.ReactNode
}) {
  const { isOpen, toggle } = useContext(SectionsContext)
  const sectionOpen = isOpen(id)
  return (
    <section
      id={`asset-section-${id}`}
      className={cn(
        'scroll-mt-4 overflow-hidden rounded-lg border border-gray-300 bg-white',
        className,
      )}
    >
      {/* Título e ícone maiores: teste de layout só no patrimônio (Maicol,
          20/12/2026) */}
      {/* eslint-disable-next-line no-restricted-syntax -- 18 px fora da escala de propósito: teste de layout */}
      <h3 className="text-[18px] leading-6 font-semibold text-gray-900">
        {/* A faixa cinza é a do cabeçalho das janelas (Maicol, 01/01/2027) */}
        <div
          className={cn(
            'flex items-center gap-2 bg-gray-100 pr-5',
            sectionOpen && 'border-b border-gray-300',
          )}
        >
          <button
            type="button"
            aria-expanded={sectionOpen}
            onClick={() => toggle(id)}
            className={cn(
              'flex items-center gap-2.5 py-3.5 pl-5 text-left',
              !hint && 'flex-1',
            )}
          >
            <Icon aria-hidden size={18} className="text-gray-600" />
            <span>{title}</span>
          </button>
          {hint && <div className="flex flex-1 items-center">{hint}</div>}
          {sectionOpen && action}
          <button
            type="button"
            aria-hidden
            tabIndex={-1}
            onClick={() => toggle(id)}
          >
            <IconChevronDown
              size={ICON_SIZE.md}
              className={cn(
                'shrink-0 text-gray-500 transition-transform',
                sectionOpen && 'rotate-180',
              )}
            />
          </button>
        </div>
      </h3>
      <div className={cn('p-5', !sectionOpen && 'hidden')}>{children}</div>
    </section>
  )
}

export function AssetDialog({
  assetId,
  open,
  onOpenChange,
  initialTab = 'asset',
  printProcess,
  onOpenOther,
  sectors,
  groups,
}: Props) {
  const queryClient = useQueryClient()
  const alertDialog = useAlertDialog()
  const { hasAnyPermission } = usePermissions()
  const canEdit = hasAnyPermission(EDIT)
  const [tab, setTab] = useState<AssetTab>(initialTab)
  // Outras configurações (24/12/2026): a ligação com outros equipamentos,
  // que só aparece a partir do segundo equipamento equivalente
  const { data: linksData } = useQuery({
    enabled: open && !!assetId,
    queryKey: ['asset-links', assetId],
    queryFn: () => getAssetLinks(assetId as string),
  })
  const links = linksData?.data ?? { linked: [], candidates: [] }
  const hasOther = links.linked.length > 0 || links.candidates.length > 0
  // O resumo abre a janela; as outras seções abrem pelo título ou pelo atalho
  const [openSections, setOpenSections] = useState<AssetTab[]>(['asset'])
  const openSection = (id: AssetTab) =>
    setOpenSections((list) => (list.includes(id) ? list : [...list, id]))
  const sections = {
    isOpen: (id: AssetTab) => openSections.includes(id),
    toggle: (id: AssetTab) =>
      setOpenSections((list) =>
        list.includes(id) ? list.filter((item) => item !== id) : [...list, id],
      ),
  }
  // A empresa trabalha com gráfica rápida: a máquina ganha a aba da impressão
  const { data: businessLines } = useQuery({
    staleTime: 60_000,
    queryKey: ['company-business-lines'],
    queryFn: async () => {
      const res = await getItem({ route: '/company/business-lines' })
      return res.success ? res.data : null
    },
  })
  const quickPrint = !!businessLines?.worksWithQuickPrint
  const offsetPrint = !!businessLines?.worksWithOffset
  const [selling, setSelling] = useState(false)
  const [saving, setSaving] = useState(false)
  const [duplicating, setDuplicating] = useState(false)
  const [saveHandle, setSaveHandle] = useState<AssetSaveHandle | null>(null)
  // O preço alterado na seção Precificação: o mesmo Salvar grava (24/12/2026)
  const [priceHandle, setPriceHandle] = useState<AssetSaveHandle | null>(null)

  useEffect(() => {
    if (open) setTab(initialTab)
  }, [open, initialTab])

  const { data, isLoading } = useQuery({
    queryKey: ['asset', assetId],
    queryFn: () => getAsset({ id: assetId! }),
    enabled: open && !!assetId,
  })
  const asset = data?.data

  // Bem inativo (ou vendido) não recebe custo, configuração nem venda: a API
  // recusa, e reativar vem antes
  const isInactive = asset?.status === 'INACTIVE'

  // Fechar com o cadastro alterado avisa, como no processo
  const close = () => {
    if (!saveHandle?.dirty && !priceHandle?.dirty) return onOpenChange(false)
    alertDialog.open({
      title: 'Descartar alterações',
      description:
        'O que mudou no cadastro ou no preço ainda não foi salvo. Fechar descarta essas alterações.',
      confirmLabel: 'Descartar',
      confirmVariant: 'error',
      onConfirm: () => onOpenChange(false),
    })
  }

  const save = async () => {
    if (!saveHandle) return onOpenChange(false)
    setSaving(true)
    const ok = await saveHandle.save()
    // O cadastro primeiro; depois o preço que mudou na seção Precificação
    const priced = ok && priceHandle?.dirty ? await priceHandle.save() : ok
    setSaving(false)
    if (ok && priced) onOpenChange(false)
    else if (!ok) setTab('asset')
    else goTo('account')
  }

  // Registro com histórico é inativado, não excluído: o patrimônio tem
  // depreciação, custos e configurações usadas em composições
  const toggleActive = () => {
    if (!asset) return
    alertDialog.open({
      title: isInactive ? 'Reativar patrimônio' : 'Inativar patrimônio',
      description: isInactive
        ? 'O bem volta a depreciar e a aparecer nas listas e composições.'
        : 'O bem para de depreciar e deixa de aparecer nas composições. O histórico é preservado, e ele pode ser reativado depois.',
      confirmLabel: isInactive ? 'Reativar' : 'Inativar',
      confirmVariant: isInactive ? 'default' : 'error',
      onConfirm: async () => {
        const response = await setAssetActive({
          id: asset.id,
          active: isInactive,
        })
        if (!response.success) {
          toast.error(response.message)
          return
        }
        toast.success(
          isInactive ? 'Patrimônio reativado' : 'Patrimônio inativado',
        )
        // Configuração em composição: a inativação vale, com o aviso (P-16)
        response.warnings.forEach((warning) =>
          toast.warning(warning.message, {
            description: warning.compositions
              .map((item) => item.name)
              .join(', '),
          }),
        )
        queryClient.invalidateQueries({ queryKey: ['asset', asset.id] })
        queryClient.invalidateQueries({ queryKey: ['assets'] })
      },
    })
  }

  const summary = asset
    ? [
        ...(asset.registerType
          ? [assetRegisterTypeObj[asset.registerType]]
          : []),
        asset.sector || 'Sem setor',
        // Com o tipo no começo da linha, o genérico não repete que é simples
        ...(asset.detailed && asset.unit
          ? [assetUnitShort[asset.unit]]
          : asset.registerType
            ? []
            : ['cadastro simplificado']),
        asset.monthlyDepreciation === null
          ? 'depreciação não calculada'
          : `depreciação ${formatCurrencyToBrl(asset.monthlyDepreciation)}/mês`,
      ].join(' · ')
    : ''

  // A seção Impressão é da impressora gráfica (19/12/2026): a máquina por
  // unidade, que é como a impressora gráfica vende. A guilhotina (por hora)
  // e a impressora de lona (por m²) não veem
  // Com o tipo de cadastro, vale ele (23/12/2026)
  const showPrinting =
    !!asset &&
    (asset.registerType
      ? (asset.registerType === 'GRAPHIC_PRINTER' && quickPrint) ||
        (asset.registerType === 'OFFSET_PRINTER' && offsetPrint)
      : (quickPrint || offsetPrint) &&
        asset.kind === 'MACHINES' &&
        (asset.unit === 'UN' || asset.unit === null))

  // A seção pedida ao abrir (a impressão, as configurações) rola para a vista
  const loadedId = asset?.id
  useEffect(() => {
    if (!open || !loadedId) return
    // Outro bem: só o resumo e a seção pedida ficam abertos
    setOpenSections(tab === 'asset' ? ['asset'] : ['asset', tab])
    if (tab === 'asset') return
    const timer = setTimeout(() => {
      document
        .getElementById(`asset-section-${tab}`)
        ?.scrollIntoView({ block: 'start' })
    }, 150)
    return () => clearTimeout(timer)
  }, [open, loadedId, tab])

  // Os atalhos no alto da janela: a tela é longa, e o centro de custos fica
  // abaixo do resumo (Maicol não achou os custos, 19/12/2026)
  const shortcuts: { id: AssetTab; label: string }[] = asset
    ? [
        { id: 'asset', label: 'Resumo' },
        ...(showPrinting ? [{ id: 'print' as const, label: 'Impressão' }] : []),
        ...(asset.detailed
          ? [
              { id: 'costs' as const, label: 'Centro de custos' },
              { id: 'setups' as const, label: 'Configurações produtivas' },
              { id: 'account' as const, label: 'Precificação' },
              ...(hasOther
                ? [{ id: 'other' as const, label: 'Outras configurações' }]
                : []),
              { id: 'readings' as const, label: 'Leituras' },
            ]
          : []),
        { id: 'usage', label: 'Utilização' },
      ]
    : []
  const goTo = (id: AssetTab) => {
    openSection(id)
    // Depois de a seção abrir, para a rolagem parar no lugar certo
    setTimeout(
      () =>
        document
          .getElementById(`asset-section-${id}`)
          ?.scrollIntoView({ block: 'start', behavior: 'smooth' }),
      50,
    )
  }

  return (
    <Dialog open={open} onOpenChange={(value) => (value ? null : close())}>
      <DialogContent className="sm:max-w-[1180px]">
        <TooltipProvider>
          <DialogHeader>
            <DialogTitle>
              <div className="flex flex-wrap items-center gap-3">
                <span>
                  {asset ? `Editar patrimônio · ${asset.name}` : 'Patrimônio'}
                </span>
                {asset && (
                  <Badge
                    status
                    variant={assetLifeStatusObj[asset.status].variant}
                  >
                    {assetLifeStatusObj[asset.status].text}
                  </Badge>
                )}
                {asset?.status === 'INCONSISTENT' && <InconsistencyHint />}
              </div>
            </DialogTitle>
            {asset ? (
              <DialogDescription asChild>
                <div className="flex flex-wrap items-center gap-x-1 text-sm text-gray">
                  <span>{summary} ·</span>
                  <UsedInLine
                    processes={asset.processes}
                    products={asset.products}
                  />
                </div>
              </DialogDescription>
            ) : (
              <DialogDescription hidden></DialogDescription>
            )}
          </DialogHeader>
          <DialogBody className="p-0">
            {isLoading || !asset ? (
              <div className="space-y-4 p-6">
                <Skeleton className="h-10 w-80" />
                <Skeleton className="h-40 w-full" />
              </div>
            ) : (
              // A tela do patrimônio em sequência, como no desenho
              // original (Figma 03.04; Maicol, 19/12/2026): Resumo, Centro de
              // custos, Configurações produtivas, Impressão e Leituras, uma
              // seção abaixo da outra, no lugar das abas
              <>
                <nav
                  aria-label="Seções do patrimônio"
                  className="flex flex-wrap gap-2 border-b border-gray-200 bg-white px-4 py-2"
                >
                  {shortcuts.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => goTo(item.id)}
                      className="rounded-md border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:border-primary hover:text-primary"
                    >
                      {item.label}
                    </button>
                  ))}
                </nav>
                {/* Rolagem própria com a barra sempre à vista: a área de rolagem
                    do Radix não rolava com altura máxima (Maicol, 20/12/2026) */}
                <div className="scrollbar-visible max-h-[calc(100dvh-290px)] overflow-y-scroll">
                  <SectionsContext.Provider value={sections}>
                    <div className="space-y-4 bg-gray-50 p-4">
                      <AssetSection
                        id="asset"
                        title="Resumo"
                        Icon={IconBuildingWarehouse}
                      >
                        <AssetForm
                          asset={asset}
                          sectors={sectors}
                          groups={groups}
                          canEdit={canEdit && !isInactive}
                          onSaveHandle={setSaveHandle}
                        />
                      </AssetSection>
                      {showPrinting && (
                        <AssetSection
                          id="print"
                          title="Impressão"
                          Icon={IconPrinter}
                          hint={
                            quickPrint &&
                            asset.registerType !== 'OFFSET_PRINTER' && (
                              <PrintHint />
                            )
                          }
                        >
                          <AssetPrintingTab
                            asset={asset}
                            canEdit={canEdit && !isInactive}
                            quickPrint={quickPrint}
                            offsetPrint={offsetPrint}
                            fixedKind={
                              asset.registerType === 'GRAPHIC_PRINTER'
                                ? 'digital'
                                : asset.registerType === 'OFFSET_PRINTER'
                                  ? 'offset'
                                  : undefined
                            }
                            initialKind={
                              printProcess === 'quickPrint'
                                ? 'digital'
                                : printProcess === 'offset'
                                  ? 'offset'
                                  : undefined
                            }
                          />
                        </AssetSection>
                      )}
                      {asset.detailed && (
                        <>
                          <AssetSection
                            id="costs"
                            title="Centro de custos"
                            Icon={IconReceipt}
                            hint={<CostsHint />}
                          >
                            <CostsTab asset={asset} isInactive={isInactive} />
                          </AssetSection>
                          <AssetSection
                            id="setups"
                            title="Configurações produtivas"
                            Icon={IconAdjustments}
                            hint={<SetupsHint />}
                            action={
                              !isInactive && (
                                <PermissionGate permissions={EDIT}>
                                  <SetupModal asset={asset} />
                                </PermissionGate>
                              )
                            }
                          >
                            <SetupsTab asset={asset} isInactive={isInactive} />
                          </AssetSection>
                          <AssetSection
                            id="account"
                            title="Precificação"
                            Icon={IconCurrencyReal}
                          >
                            <AssetAccountSection
                              asset={asset}
                              onPriceHandle={setPriceHandle}
                            />
                          </AssetSection>
                          {hasOther && (
                            <AssetSection
                              id="other"
                              title="Outras configurações"
                              Icon={IconLink}
                            >
                              <AssetLinksBlock
                                asset={asset}
                                links={links}
                                canEdit={canEdit && !isInactive}
                              />
                            </AssetSection>
                          )}
                          <AssetSection
                            id="readings"
                            title="Leituras"
                            Icon={IconGauge}
                            hint={<ReadingsHint />}
                          >
                            <AssetReadingsCard
                              assetId={asset.id}
                              unit={asset.unit}
                            />
                          </AssetSection>
                        </>
                      )}
                      <AssetSection
                        id="usage"
                        title="Utilização"
                        Icon={IconListDetails}
                      >
                        <AssetUsageSection asset={asset} />
                      </AssetSection>
                    </div>
                  </SectionsContext.Provider>
                </div>
              </>
            )}
          </DialogBody>
          <DialogFooter className="sm:justify-between">
            <div className="flex flex-wrap gap-3">
              {asset && (
                <PermissionGate permissions={EDIT}>
                  {!isInactive && (
                    <Button
                      type="button"
                      variant="neutralOutline"
                      LeftIcon={IconCurrencyReal}
                      onClick={() => setSelling(true)}
                    >
                      Vender
                    </Button>
                  )}
                  {!isInactive && (
                    <Button
                      type="button"
                      variant="neutralOutline"
                      LeftIcon={IconCopy}
                      onClick={() => setDuplicating(true)}
                    >
                      Duplicar
                    </Button>
                  )}
                  {/* Vendido não volta: a API recusa reativar */}
                  {!asset.sale && (
                    <Button
                      type="button"
                      variant={isInactive ? 'successOutline' : 'errorOutline'}
                      LeftIcon={isInactive ? IconRestore : IconBan}
                      onClick={toggleActive}
                    >
                      {isInactive ? 'Reativar' : 'Inativar'}
                    </Button>
                  )}
                </PermissionGate>
              )}
            </div>
            <div className="flex gap-3">
              <Button type="button" variant="neutralOutline" onClick={close}>
                Cancelar
              </Button>
              <PermissionGate permissions={EDIT}>
                <Button
                  type="button"
                  RightIcon={IconCircleCheck}
                  isLoading={saving}
                  disabled={!asset || isInactive}
                  onClick={save}
                >
                  Salvar
                </Button>
              </PermissionGate>
            </div>
          </DialogFooter>
          {asset && (
            <DuplicateAssetModal
              asset={asset}
              open={duplicating}
              onOpenChange={setDuplicating}
              onDuplicated={(created) => onOpenOther?.(created.id)}
            />
          )}
          {asset && (
            <SellAssetModal
              asset={asset}
              open={selling}
              onOpenChange={() => setSelling(false)}
            />
          )}
        </TooltipProvider>
      </DialogContent>
    </Dialog>
  )
}
