'use client'

// O processo por dentro (MS-11): a mesma etapa da composição do produto —
// linhas de recurso único, escolha ou lista, opções com consumo próprio,
// regras de venda, tempo e tipo de tarefa —, com uma simulação na medida e
// os produtos que o usam. Os diálogos são os mesmos da composição, para o
// processo e o produto se comportarem igual. Desde 06/10/2026 o card
// Processo não tem botão próprio: salva no rodapé do diálogo ou da página,
// como o produto (PAD-5); a Simulação é o mesmo card do produto (PAD-6) e
// aceita uma base simulada (§9.1); as fórmulas entram pelas linhas (IP-2).

// React / Next
import { InfoHint } from '@/components/common/InfoHint'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { FEATURES } from '@/consts/features'
import { RiskHint } from '@/components/common/RiskHint'
import Link from 'next/link'
import { useRouter } from '@/hooks/useRouter'
import { useTaskTypeOptions } from '@/hooks/useTaskTypeOptions'
import { useEffect, useMemo, useState } from 'react'

// UI
import {
  Table,
  TableRow,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { TypedNumberInput } from '@/components/common/TypedNumberInput'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { TooltipProvider } from '@/components/ui/tooltip'
import {
  Card,
  CardTitle,
  CardHeader,
  CardFooter,
  CardContent,
} from '@/components/ui/card'

// Components
import {
  Dialog,
  DialogBody,
  DialogTitle,
  DialogHeader,
  DialogContent,
  DialogDescription,
} from '@/components/ui/dialog'
import { Topbar } from '@/components/common/Topbar'
import { ActionButton } from '@/components/common/ActionButton'
import { SelectBasic } from '@/components/common/form/FormSelect'
import { PermissionGate } from '@/components/common/PermissionGate'
import {
  LineDialog,
  NewLineDialog,
  OptionsDialog,
} from '../../../[id]/composicao/components/AssemblyDialogs'
import {
  DurationInput,
  formatDuration,
  type DurationPrecision,
} from '@/components/common/DurationInput'

// Types
import {
  formulaInputs,
  type SaleRules,
  type QuantityMode,
  type FormulaInput,
  type ComputedLine,
  type ComputedBlock,
  type AssemblyMeasure,
  type AfterBase,
  sellsByEquipment,
} from '../../../[id]/composicao/assembly'
import type { ResourceKind, DimensionRule } from '../../types'
import { ClosedPriceDialog } from './ClosedPriceDialog'
import { ProcessSaleFields } from './ProcessSaleFields'
import type { PriceEditHandle } from '@/app/(app-sidebar)/precificacao/components/EditPriceModal'
import { ResourceKindButtons } from '../../../[id]/composicao/components/ResourceKindButtons'
import { SimulationCard } from '../../../[id]/composicao/components/SimulationCard'
import { UsualStepsPicker } from './UsualStepsPicker'
import { ProductFields } from '@/app/(app-sidebar)/configuracoes/produtos/[id]/composicao/components/ProductFields'
import { ProductFormulas } from '@/app/(app-sidebar)/configuracoes/produtos/[id]/composicao/components/ProductFormulas'

// Actions
import {
  getUsualNext,
  setUsualNext,
  addProcessLine,
  setProcessStage,
  getProcessDetail,
  updateProcessLine,
  removeProcessLine,
  updateProcessMeta,
  addProcessField,
  addProcessFormula,
  getProcessResources,
  addProcessLineOption,
  removeProcessLineOption,
  setComplementApproval,
} from '@/actions/processes'

// Hooks / Store / Consts
import { useMoney } from '@/hooks/useMoney'
import { usePermissions } from '@/hooks/usePermissions'
import { useCompanySectors } from '@/hooks/queries/useCompanySectors'
import { useAlertDialog } from '@/store/useAlertDialog'
import {
  formulaLabel,
  resourceKindObj,
  dimensionRuleOptions,
  afterBaseOptions,
} from '@/consts/processes'
import { ResourceKindLabel } from '@/components/common/ResourceKindIcon'
import { setComplementFollows } from '@/actions/product-complements'

// Third-party
import { toast } from 'sonner'
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

// Icons
import {
  IconClock,
  IconTrash,
  IconPencil,
  IconCircleCheck,
  IconListDetails,
} from '@tabler/icons-react'
import { ICON_SIZE } from '@/components/ui/icon'

// Utils
import { cn } from '@/lib/utils'

const EDIT = ['product_settings:composition:edit']

// As opções curtas da quantidade (30/12/2026): o rótulo do campo já diz a
// pergunta, e a explicação fica na bolinha
const quantityShort: { [key in QuantityMode]: string } = {
  HIDDEN_ONE: 'Uma unidade',
  FREE: 'O vendedor informa',
  AREA_RATIO: 'Quantas cabem na base',
}

const num = (value: number, digits = 3) =>
  value.toLocaleString('pt-BR', { maximumFractionDigits: digits })

// Tempo em horas e minutos, como a composição mostra (IP-33)
// Tempo sempre em hh:mm:ss (20/11/2026): a mão de obra guarda minutos e a
// máquina por hora, horas
const amount = (
  value: number,
  unit: string,
  precision: DurationPrecision = 'hms',
) => {
  if (unit === 'min') return formatDuration(value, precision)
  if (unit === 'h') return formatDuration(value * 60, precision)
  return `${num(value)} ${unit}`
}

// O campo que a fórmula consome está zerado na simulação? (IP-35)
const zeroInput = (
  input: FormulaInput,
  block: ComputedBlock,
  line?: ComputedLine,
) => {
  const { measure: m, rules } = block
  if (input === 'quantidade') return !m.quantity
  if (input === 'largura') return !m.width
  if (input === 'altura') return !m.height
  if (input === 'área' || input === 'perímetro') return !m.width || !m.height
  // O campo do orçamento que a linha lê (IP-4); no processo vale o padrão
  if (input === 'campo extra') return line ? !line.extraValue : false
  if (input === 'tempo') return !rules.timeField || !rules.timeFieldDefault
  return false
}

type Dialog =
  | { kind: 'newLine'; lineKind?: ResourceKind }
  | { kind: 'line'; lineId: string }
  | { kind: 'options'; lineId: string }
  | null

export type ProcessSection = 'config' | 'resources' | 'usage' | 'steps'

// O que o rodapé precisa para salvar o card Processo (PAD-5): se há algo
// pendente e a ação de gravar. O diálogo e a página chamam no Salvar
export type ProcessSaveHandle = {
  dirty: boolean
  save: () => Promise<boolean>
}

const PROCESSES_PATH = '/configuracoes/produtos/processos'

// `embedded`: dentro do diálogo do processo (mesmo desenho do diálogo do
// produto, design.md §17). Cada aba monta uma seção: Processo (config),
// Composição (recursos e simulação) e Uso (usado em, fluxo dos produtos)
export function ProcessEditor({
  id,
  embedded = false,
  section,
  onSaveHandle,
  simulationOpen,
  onSimulationOpenChange,
}: {
  id: string
  embedded?: boolean
  section?: ProcessSection
  // No diálogo, a Simulação abre separada pelo botão das abas
  simulationOpen?: boolean
  onSimulationOpenChange?: (open: boolean) => void
  // O diálogo recebe o handle e põe o Salvar no rodapé dele (PAD-5)
  onSaveHandle?: (handle: ProcessSaveHandle | null) => void
}) {
  // Os tipos de tarefa cadastrados, no lugar da lista fixa (item 22)
  const taskTypes = useTaskTypeOptions()
  const show = (part: ProcessSection) => !section || section === part
  const money = useMoney()
  const router = useRouter()
  const queryClient = useQueryClient()
  const alertDialog = useAlertDialog()
  const [measure, setMeasure] = useState<AssemblyMeasure>()
  // A base simulada (§9.1): a medida e a quantidade da etapa anterior, para
  // ver "acompanha a base", "mesma medida" e "quantas cabem" na conta
  const [baseMeasure, setBaseMeasure] = useState<AssemblyMeasure | null>(null)
  const [dialog, setDialog] = useState<Dialog>(null)
  const [savedAt, setSavedAt] = useState<Date | null>(null)
  const [meta, setMeta] = useState({
    sector: '',
    afterBase: 'INHERIT' as AfterBase,
    setupMinutes: 0,
    sellerInstructions: '',
  })

  const { data, isLoading, isFetchedAfterMount } = useQuery({
    queryKey: ['process-detail', id, measure, baseMeasure],
    queryFn: () =>
      getProcessDetail({
        processId: id,
        measure,
        baseMeasure: baseMeasure ?? undefined,
      }),
    placeholderData: keepPreviousData,
  })
  const { data: resourcesRes } = useQuery({
    staleTime: Infinity,
    queryKey: ['process-resources'],
    queryFn: () => getProcessResources(),
  })
  // Os setores da empresa, do cadastro de setores (05/10/2026)
  const { sectors } = useCompanySectors()
  // As etapas seguintes usuais, vistas dos dois lados (FL-7)
  const { data: usualRes } = useQuery({
    queryKey: ['usual-next', id],
    queryFn: () => getUsualNext({ processId: id }),
  })
  // O preparo é só tempo, do gerenciador de produção: sem ele, não aparece
  const { hasFeature } = usePlanFeatures()
  const hasProduction = hasFeature(FEATURES.PRODUCTION.PRODUCTION_MANAGER)
  const { hasAnyPermission } = usePermissions()
  const canEdit = hasAnyPermission(EDIT)

  const toggleUsual = async (
    side: 'before' | 'after',
    otherId: string,
    usual: boolean,
  ) => {
    const res = await setUsualNext({
      fromProcessId: side === 'before' ? otherId : id,
      toProcessId: side === 'before' ? id : otherId,
      usual,
    })
    if (!res.success) return toast.error(res.message)
    queryClient.invalidateQueries({ queryKey: ['usual-next'] })
    queryClient.invalidateQueries({ queryKey: ['next-step'] })
  }

  const detail = data?.data
  const block = detail?.block

  useEffect(() => {
    // O cartão só é preenchido com a leitura feita nesta abertura. O dado
    // guardado de uma abertura anterior pode estar velho: depois de salvar
    // "Da etapa anterior", reabrir mostrava "Medida própria", e o Salvar
    // seguinte regravava o valor antigo (30/12/2026)
    if (detail && !measure && isFetchedAfterMount) {
      setMeasure(detail.measure)
      // O processo que acompanha a base já abre simulado depois dela: é
      // assim que ele é usado, e a medida vem da base (08/10/2026)
      if (detail.meta.afterBase === 'INHERIT') setBaseMeasure(detail.measure)
      setMeta({
        sector: detail.block.sector,
        afterBase: detail.meta.afterBase,
        setupMinutes: detail.block.setupMinutes,
        sellerInstructions: detail.meta.sellerInstructions,
      })
    }
  }, [detail, measure, isFetchedAfterMount])

  // A janela do valor fechado por faixa do complemento (23/12/2026)
  const [closedOpen, setClosedOpen] = useState(false)
  // O preço mudado no quadro de precificação, que o Salvar da página grava
  const [priceHandle, setPriceHandle] = useState<PriceEditHandle | null>(null)

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['process-detail', id] }),
      queryClient.invalidateQueries({ queryKey: ['process-list'] }),
      queryClient.invalidateQueries({ queryKey: ['sale-form'] }),
    ])

  const run = async (
    action: Promise<{ success: boolean; message: string }>,
    success?: string,
  ) => {
    const res = await action
    if (!res.success) return toast.error(res.message)
    if (success) toast.success(success)
    setSavedAt(new Date())
    await refresh()
  }

  // O card Processo não tem botão próprio (PAD-5): o que mudou nele é
  // gravado pelo Salvar do rodapé, do diálogo ou da página
  const metaChanged =
    !!detail &&
    !!block &&
    (meta.sector !== block.sector ||
      meta.afterBase !== detail.meta.afterBase ||
      meta.setupMinutes !== block.setupMinutes ||
      meta.sellerInstructions !== detail.meta.sellerInstructions)
  const saveMeta = useMemo(
    () => async () => {
      if (!metaChanged) return true
      const res = await updateProcessMeta({
        processId: id,
        values: {
          sector: meta.sector,
          afterBase: meta.afterBase,
          setupMinutes: meta.setupMinutes,
          sellerInstructions: meta.sellerInstructions,
        },
      })
      if (!res.success) {
        toast.error(res.message)
        return false
      }
      toast.success('Processo salvo')
      setSavedAt(new Date())
      await refresh()
      return true
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [metaChanged, meta, id],
  )
  useEffect(() => {
    if (!onSaveHandle || !show('config')) return
    onSaveHandle({ dirty: metaChanged, save: saveMeta })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [metaChanged, saveMeta])

  if (isLoading || !detail || !block || !measure) {
    // O Topbar aparece já (o título tem esqueleto próprio) e, embaixo, os
    // cartões no formato da tela
    const fields = (count: number) =>
      Array.from({ length: count }, (_, index) => (
        <div key={index} className="space-y-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-10 w-full" />
        </div>
      ))
    return (
      <div className="space-y-5">
        {!embedded && (
          <Topbar title="" previousPage="/configuracoes/produtos/processos" />
        )}
        <div
          className={cn(
            'grid grid-cols-1 gap-5',
            !embedded && 'xl:grid-cols-3',
          )}
        >
          <Card className={cn(!embedded && 'xl:col-span-2')}>
            <CardHeader>
              <Skeleton className="h-5 w-32" />
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 px-6 sm:grid-cols-3">
              {fields(3)}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <Skeleton className="h-5 w-32" />
            </CardHeader>
            <CardContent className="grid grid-cols-3 gap-3 px-6">
              {fields(3)}
            </CardContent>
          </Card>
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-40" />
          </CardHeader>
          <CardContent className="space-y-3 px-6">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </CardContent>
        </Card>
      </div>
    )
  }

  const hostId = detail.hostId
  const lineOf = (lineId: string) =>
    block.lines.find((line) => line.id === lineId)

  // "Como este setor vende" (29/09/2026): setor que vende por equipamento
  // não tem linha de mão de obra; o impressor já está dentro do m²
  const sectorSales = resourcesRes?.data?.sectorSales
  const laborBlocked = sellsByEquipment(sectorSales, block.sector)
    ? `${block.sector} vende por ${sectorSales?.[block.sector]}: quem trabalha nele já está dentro do custo do equipamento. Não há linha de mão de obra deste setor; o acabamento feito por outro setor entra pela mão de obra dele.`
    : undefined

  // O que a fórmula do processo pode ler (IP-2): as medidas simuladas, os
  // campos do processo e o material das outras linhas (MT-10.1)
  const lineRefs: { [name: string]: number } = {}
  block.lines.forEach((line) => {
    const selected = line.selected
    if (!selected) return
    if (selected.profile) {
      lineRefs[`${line.name} · X`] = selected.profile.x / 1000
      lineRefs[`${line.name} · Y`] = selected.profile.y / 1000
    }
    if (selected.sheet) {
      lineRefs[`${line.name} · largura`] = selected.sheet.width
      lineRefs[`${line.name} · altura`] = selected.sheet.height
    }
    if (selected.weight) lineRefs[`${line.name} · peso`] = selected.weight
  })
  const testVars: { [name: string]: number } = {
    largura: block.measure.width,
    altura: block.measure.height,
    área: block.measure.width * block.measure.height,
    perímetro: 2 * (block.measure.width + block.measure.height),
    quantidade: block.measure.quantity,
    tempo: 0,
    ...Object.fromEntries(
      detail.fields.map((field) => [field.name, field.defaultValue]),
    ),
    ...lineRefs,
  }
  const createFormula = async (values: {
    name: string
    expression: string
  }) => {
    const res = await addProcessFormula({ hostId, ...values })
    if (!res.success) {
      toast.error(res.message)
      return null
    }
    toast.success('Fórmula criada')
    await refresh()
    return res.data
  }

  // "Outro cálculo": o campo do orçamento nasce do tipo de cálculo
  const createField = async (values: {
    name: string
    defaultValue: number
    allowsFraction: boolean
  }) => {
    const res = await addProcessField({ hostId, ...values })
    if (!res.success) {
      toast.error(res.message)
      return false
    }
    toast.success('Campo acrescentado')
    await refresh()
    return true
  }

  // Salvar e Fechar da página (como na composição do produto): o que pode
  // estar pendente é o card Processo; as linhas gravam por ação (IP-40)
  const pendingPrice = !!priceHandle?.dirty
  const savePage = async () => {
    // O quadro avisa o que impediu
    if (priceHandle?.dirty && !(await priceHandle.save())) return
    if (await saveMeta()) router.push(PROCESSES_PATH)
  }
  const closePage = () => {
    if (!metaChanged && !pendingPrice) return router.push(PROCESSES_PATH)
    alertDialog.open({
      title: 'Sair sem salvar o processo?',
      description: pendingPrice
        ? 'As linhas da composição já estão gravadas. Só o preço mudado no quadro de precificação ainda não foi salvo.'
        : 'As linhas da composição já estão gravadas. Só o que foi mudado no card Processo ainda não foi salvo.',
      confirmLabel: 'Sair',
      cancelLabel: 'Cancelar',
      onConfirm: async () => {
        router.push(PROCESSES_PATH)
      },
    })
  }

  const removeLine = (line: ComputedLine) =>
    alertDialog.open({
      title: `Remover ${line.name}?`,
      // Os produtos acompanham o processo (CP-21)
      description: detail.usedIn.length
        ? `A linha sai do processo e ${detail.usedIn.length === 1 ? 'do produto que o usa' : `dos ${detail.usedIn.length} produtos que o usam`}, menos onde ela foi ajustada só para o produto.`
        : 'A linha sai do processo.',
      confirmLabel: 'Remover',
      cancelLabel: 'Cancelar',
      confirmVariant: 'error',
      onConfirm: async () => {
        const res = await removeProcessLine({ hostId, lineId: line.id })
        if (!res.success) throw new Error(res.message)
        await refresh()
      },
      toastMsg: { success: 'Linha removida', error: 'Erro ao remover a linha' },
    })

  const rules = block.rules

  // As regras da etapa ficam nos seletores do cabeçalho, como no produto
  // (03/10/2026): no processo elas são as regras originais, que os produtos
  // acompanham (CP-21)
  const saveStage = (
    patch: Partial<SaleRules>,
    extra: { name?: string; taskType?: string } = {},
    message = 'Processo configurado',
  ) =>
    run(
      setProcessStage({
        hostId,
        // Sobre as regras do processo, e não as da simulação depois da base
        rules: Object.keys(patch).length
          ? { ...block.originalRules, ...patch }
          : block.originalRules,
        ...extra,
      }),
      message,
    )

  const measureText = (() => {
    const m = block.measure
    const qty = `${num(m.quantity)} ${m.quantity === 1 ? 'unidade' : 'unidades'}`
    if (rules.dimension === 'NONE') {
      return rules.followsBase ? qty : 'uma vez por pedido'
    }
    const size = `${num(m.width)} × ${num(m.height)} m`
    return rules.dimension === 'SAME_AS_PARENT'
      ? `${qty} · mesma medida da base (${size})`
      : `${qty} · ${size}`
  })()

  // As regras que valem depois de uma base: quem "acompanha a base" herda a
  // medida e a quantidade dela, seja qual for a regra própria (como na
  // composição do produto). Quem tem "medida própria" usa as regras próprias
  const simRules =
    baseMeasure && meta.afterBase === 'INHERIT'
      ? {
          ...rules,
          dimension: 'SAME_AS_PARENT' as const,
          quantityMode: 'HIDDEN_ONE' as const,
        }
      : rules

  // Só pede ao usuário o que não vem da base (08/10/2026): a quantidade
  // quando o vendedor informa, e a medida quando é própria
  const ownQuantity =
    !baseMeasure || (!simRules.followsBase && simRules.quantityMode === 'FREE')
  const ownSize =
    !baseMeasure || !['SAME_AS_PARENT', 'NONE'].includes(simRules.dimension)
  const ownFields = [
    ...(ownQuantity ? ['quantity' as const] : []),
    ...(ownSize ? ['width' as const, 'height' as const] : []),
  ]

  // As regras herdadas aplicadas na simulação (§9.1): com a base ligada, o
  // cabeçalho explica de onde veio a quantidade e a medida
  const baseText = baseMeasure
    ? [
        simRules.followsBase
          ? `quantidade da base (${num(baseMeasure.quantity)})`
          : simRules.quantityMode === 'AREA_RATIO'
            ? 'quantas cabem na base'
            : simRules.quantityMode === 'HIDDEN_ONE'
              ? 'uma unidade'
              : 'quantidade própria',
        simRules.dimension === 'SAME_AS_PARENT'
          ? `medida da base (${num(baseMeasure.width)} × ${num(baseMeasure.height)} m)`
          : simRules.dimension === 'NONE'
            ? 'sem medida'
            : 'medida própria',
      ].join(' · ')
    : null

  // A Simulação (PAD-6): o mesmo card do produto. Com a base ligada, as
  // regras herdadas entram na conta (§9.1)
  const simulation = (
    <SimulationCard
      hideHeader={embedded}
      idPrefix="process-sim"
      description="Confira o consumo numa medida. Não grava nada."
      measure={measure}
      onMeasureChange={setMeasure}
      measureLabel={baseMeasure ? 'Medida própria do processo' : undefined}
      fields={ownFields}
      measureNote="Nada a informar: a quantidade e a medida vêm da base."
      results={[
        { label: 'Custo', value: money(detail.cost) },
        {
          label: 'Venda',
          value: money(detail.sale),
          tone: 'success',
        },
      ]}
      footer={
        baseText ? (
          <p className="text-sm text-gray">Depois da base: {baseText}.</p>
        ) : undefined
      }
    >
      <div className="space-y-3 rounded-lg border border-gray-200 p-3">
        <label className="flex items-start gap-3">
          <Switch
            className="mt-0.5"
            checked={!!baseMeasure}
            onCheckedChange={(checked) =>
              setBaseMeasure(checked ? { ...block.measure, ...measure } : null)
            }
            aria-label="Simular depois de outra etapa"
          />
          <span>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-medium text-gray-800">
                Simular depois de outra etapa
              </span>
              <InfoHint title="Simular com as regras">
                <p>
                  Aplica as regras da etapa na simulação: acompanhar a
                  quantidade da base, usar a medida dela e quantas peças cabem
                  nela.
                </p>
              </InfoHint>
            </div>
          </span>
        </label>
        {baseMeasure && (
          <p className="text-xs font-medium text-gray-700">
            Medidas da etapa anterior
          </p>
        )}
        {baseMeasure && (
          <div className="grid grid-cols-3 gap-3">
            {(
              [
                ['quantity', 'Qtd.'],
                ['width', 'Larg. (m)'],
                ['height', 'Alt. (m)'],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="space-y-2">
                <Label htmlFor={`sim-base-${key}`}>{label}</Label>
                <TypedNumberInput
                  id={`sim-base-${key}`}
                  value={baseMeasure[key]}
                  onValueChange={(value) =>
                    setBaseMeasure((current) => ({ ...current!, [key]: value }))
                  }
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </SimulationCard>
  )

  return (
    <TooltipProvider>
      <div className="space-y-5">
        {!embedded && (
          <Topbar
            title={block.name}
            previousPage="/configuracoes/produtos/processos"
            supportText={`${detail.category} · ${block.sector}${
              detail.meta.active ? '' : ' · inativo'
            }`}
          />
        )}

        {/* 1. O que o processo é e como se comporta na venda */}
        {(show('config') || (!embedded && show('resources'))) && (
          <div
            className={cn(
              'grid grid-cols-1 gap-5',
              !embedded && 'xl:grid-cols-3',
            )}
          >
            {show('config') && (
              <Card className={cn(!embedded && 'xl:col-span-2')}>
                <CardHeader className="flex-row flex-wrap items-start justify-between gap-4 space-y-0">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <CardTitle>Processo</CardTitle>
                      <InfoHint title="Processo">
                        <p>
                          Os mesmos campos do cadastro do processo. O que a
                          etapa usa fica na Composição.
                        </p>
                      </InfoHint>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="grid grid-cols-1 gap-4 px-6 sm:grid-cols-3">
                  <SelectBasic
                    name="process-sector"
                    label="Setor"
                    // O setor do processo entra mesmo inativo: sem ele o campo
                    // ficava vazio (20/11/2026)
                    options={(meta.sector && !sectors.includes(meta.sector)
                      ? [meta.sector, ...sectors]
                      : sectors
                    ).map((item) => ({
                      value: item,
                      label: item,
                    }))}
                    value={meta.sector}
                    onChange={(value) =>
                      value &&
                      setMeta((current) => ({
                        ...current,
                        sector: String(value),
                      }))
                    }
                  />
                  <SelectBasic
                    name="process-after-base"
                    label="Origem das medidas"
                    labelSuffix={
                      <InfoHint title="Origem das medidas">
                        <p>
                          <strong>Medida própria:</strong> o orçamento pede a
                          medida e a quantidade ao vendedor, como num serviço
                          principal ou numa instalação.
                        </p>
                        <p>
                          <strong>Da etapa anterior:</strong> não pede nada ao
                          vendedor; usa a medida e a quantidade da etapa
                          anterior, como num acabamento (bainha, ilhós,
                          laminação).
                        </p>
                      </InfoHint>
                    }
                    options={afterBaseOptions}
                    value={meta.afterBase}
                    onChange={(value) =>
                      value &&
                      setMeta((current) => ({
                        ...current,
                        afterBase: value as AfterBase,
                      }))
                    }
                  />
                  {/* Só tempo, para o gerenciador de produção (ELITE): não soma
                      custo nem preço (31/12/2026) */}
                  {hasProduction && (
                    <div className="flex flex-col">
                      <div className="flex items-center gap-1.5 mb-2">
                        <Label htmlFor="process-setup">Preparo (hh:mm)</Label>
                        <InfoHint title="Preparo">
                          <p>
                            Informe o tempo para preparar o trabalho antes de
                            produzir: ligar a máquina, carregar o material,
                            ajustar.
                          </p>
                          <p>Use a média; dá para corrigir depois.</p>
                          <p>
                            Conta uma vez por pedido, só no tempo da produção.
                            Não muda o custo nem o preço.
                          </p>
                        </InfoHint>
                      </div>
                      <DurationInput
                        id="process-setup"
                        value={meta.setupMinutes}
                        onChange={(minutes) =>
                          setMeta((current) => ({
                            ...current,
                            setupMinutes: minutes ?? 0,
                          }))
                        }
                      />
                    </div>
                  )}
                  <div className="space-y-2 sm:col-span-3">
                    <Label htmlFor="process-instructions">
                      Instruções para o vendedor
                    </Label>
                    <Textarea
                      id="process-instructions"
                      placeholder="O que perguntar ao cliente, o que conferir antes de fechar"
                      value={meta.sellerInstructions}
                      onChange={(event) =>
                        setMeta((current) => ({
                          ...current,
                          sellerInstructions: event.target.value,
                        }))
                      }
                    />
                  </div>
                  {/* Os campos do orçamento só aparecem quando o processo
                      tem algum (30/12/2026): eles nascem do tipo de cálculo
                      escolhido na linha ("Outro cálculo"); aqui ficam para
                      ajustar o nome e o valor padrão */}
                  {detail.fields.length > 0 && (
                    <div className="border-t border-gray-100 pt-4 sm:col-span-3">
                      <ProductFields
                        bare
                        productId={hostId}
                        fields={detail.fields}
                        onSaved={refresh}
                        description="Os valores que o vendedor informa na venda e que os cálculos deste processo usam."
                      />
                    </div>
                  )}
                </CardContent>
                {/* Sem botão próprio (PAD-5): o Salvar do rodapé grava */}
                {metaChanged && (
                  <CardFooter className="text-sm text-gray">
                    O que mudou aqui é gravado pelo Salvar do rodapé.
                  </CardFooter>
                )}
              </Card>
            )}

            {/* 2. Simulação (PAD-6): na página, ao lado do card Processo. No
                diálogo ela abre separada, pelo "Simular" das abas (28/10/2026) */}
            {!embedded && simulation}
          </div>
        )}

        {/* 3. As linhas: o que o setor usa nesta etapa */}
        {show('resources') && (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-1.5">
                <CardTitle>Composição</CardTitle>
                <InfoHint title="Composição">
                  <p>
                    Monte aqui o que este processo usa para ser feito: a
                    máquina, o material e a mão de obra. Acrescente cada um e
                    informe o consumo.
                  </p>
                  <p>
                    O que você montar vale para todos os produtos que usam este
                    processo.
                  </p>
                </InfoHint>
              </div>
              {detail.complement && (
                <ClosedPriceDialog
                  open={closedOpen}
                  onOpenChange={setClosedOpen}
                  processId={id}
                  processName={block.name}
                  current={detail.complement.closedPrice ?? null}
                  onSaved={() => {
                    refresh()
                    queryClient.invalidateQueries({
                      queryKey: ['product-complements'],
                    })
                  }}
                />
              )}
              {/* Antes de mexer, quem edita sabe o alcance da mudança (CP-21) */}
              {detail.usedIn.length > 0 && (
                <Badge variant="warningLight" className="w-fit">
                  {detail.usedIn.length === 1
                    ? 'Mudar a montagem muda 1 produto'
                    : `Mudar a montagem muda ${detail.usedIn.length} produtos`}
                </Badge>
              )}
            </CardHeader>
            <CardContent>
              {/* A ficha em três partes, cada uma com o seu título (Maicol,
                  30/12/2026): antes o setor aparecia três vezes, as regras de
                  venda eram frases dentro dos seletores e a venda era uma
                  faixa com duas frases. Cada campo tem o rótulo em cima e a
                  explicação na bolinha */}
              <div className="space-y-5 px-6 pb-5">
                <section className="space-y-2">
                  <p className="type-eyebrow text-gray-500">O processo</p>
                  <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-3">
                    <div className="flex flex-col sm:col-span-2">
                      <Label htmlFor="process-name-field" className="mb-2">
                        Nome
                      </Label>
                      <PermissionGate
                        permissions={EDIT}
                        fallback={
                          <p className="flex h-[var(--campo-h)] items-center text-base font-semibold text-gray-900">
                            {block.name}
                          </p>
                        }
                      >
                        <Input
                          id="process-name-field"
                          key={block.name}
                          aria-label="Nome do processo"
                          defaultValue={block.name}
                          onBlur={(event) => {
                            const value = event.target.value.trim()
                            if (value && value !== block.name) {
                              saveStage(
                                {},
                                { name: value },
                                'Processo renomeado',
                              )
                            } else {
                              event.target.value = block.name
                            }
                          }}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter')
                              event.currentTarget.blur()
                          }}
                        />
                      </PermissionGate>
                    </div>
                    <PermissionGate
                      permissions={EDIT}
                      fallback={
                        <div className="flex flex-col">
                          <Label className="mb-2">Tarefa na produção</Label>
                          <p className="flex h-[var(--campo-h)] items-center text-sm text-gray-800">
                            {block.taskType}
                          </p>
                        </div>
                      }
                    >
                      <SelectBasic
                        name="process-task"
                        label="Tarefa na produção"
                        className="w-full"
                        labelSuffix={
                          <InfoHint title="Tarefa na produção">
                            <p>
                              Escolha o tipo de tarefa que este processo vira na
                              produção. É ele que leva o trabalho ao gerenciador
                              certo.
                            </p>
                          </InfoHint>
                        }
                        options={Array.from(
                          new Set([block.taskType, ...taskTypes.options]),
                        ).map((type) => ({ value: type, label: type }))}
                        value={block.taskType}
                        onChange={(value) =>
                          value &&
                          value !== block.taskType &&
                          saveStage(
                            {},
                            { taskType: value },
                            'Tipo de tarefa alterado',
                          )
                        }
                      />
                    </PermissionGate>
                  </div>
                </section>

                <section className="space-y-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="type-eyebrow text-gray-500">
                      O que o processo usa
                    </p>
                    {/* Os valores das linhas são de uma medida: a tela diz
                        qual (28/10/2026) */}
                    <p className="text-xs text-gray">
                      Valores em {measureText}
                    </p>
                  </div>
                  {/* Os botões de acrescentar ficam no topo, antes da
                      tabela, como na etapa do produto (03/10/2026) */}
                  <PermissionGate permissions={EDIT}>
                    <ResourceKindButtons
                      disabled={laborBlocked ? { LABOR: laborBlocked } : {}}
                      onPick={(lineKind) =>
                        setDialog({ kind: 'newLine', lineKind })
                      }
                    />
                  </PermissionGate>
                </section>
              </div>
              {/* Sem recurso, o aviso ocupa o lugar da tabela: dentro dela ele
                  herdava a largura das colunas e saía cortado (30/12/2026) */}
              {block.lines.length === 0 && (
                <p className="rounded-md bg-gray-50 px-4 py-6 text-center text-sm text-gray">
                  Este processo ainda não tem recursos. Acrescente acima a
                  máquina, o material e a mão de obra que ele usa.
                </p>
              )}
              <Table
                className={cn(
                  'min-w-[860px]',
                  block.lines.length === 0 && 'hidden',
                )}
              >
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead className="w-[18%]">Recurso</TableHead>
                    <TableHead className="w-[22%]">Item</TableHead>
                    <TableHead className="w-[13%]">Consumo</TableHead>
                    <TableHead className="w-[17%]">Tipo de cálculo</TableHead>
                    <TableHead numeric className="w-[10%]">
                      Quantidade
                    </TableHead>
                    <TableHead numeric className="w-[8%]">
                      Custo
                    </TableHead>
                    <TableHead className="w-[8%] text-right">Venda</TableHead>
                    <TableHead className="w-[4%]" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {block.lines.map((line) => {
                    const unit =
                      line.selected?.unit || line.options[0]?.unit || ''
                    return (
                      <TableRow key={line.id}>
                        <TableCell>
                          <p className="font-medium text-gray-800">
                            {line.name}
                          </p>
                          <p className="text-xs text-gray">
                            <ResourceKindLabel
                              kind={line.kind}
                              label={resourceKindObj[line.kind]}
                            />
                          </p>
                          {line.optional && (
                            <Badge className="mt-1" variant="neutralLight">
                              {line.optionalDefault
                                ? 'Opcional · incluído por padrão'
                                : 'Opcional · fora por padrão'}
                            </Badge>
                          )}
                          {!line.options.length && (
                            <Badge className="mt-1" variant="errorLight">
                              Sem recurso: complete ou remova
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {line.mode === 'CHOOSE' ? (
                            <SelectBasic
                              name={`choose-${line.id}`}
                              label=""
                              className="w-full"
                              options={line.options.map((option) => ({
                                value: option.id,
                                label: option.name,
                              }))}
                              value={line.selectedId}
                              onChange={(value) =>
                                value &&
                                run(
                                  updateProcessLine({
                                    hostId,
                                    lineId: line.id,
                                    values: { selectedId: String(value) },
                                  }),
                                  'Opção padrão alterada',
                                )
                              }
                            />
                          ) : line.mode === 'LIST' ? (
                            <div>
                              <p className="text-sm text-gray-800">
                                {line.options
                                  .map((option) => option.name)
                                  .join(' · ')}
                              </p>
                              <p className="text-xs text-gray">
                                O vendedor preenche o que usou
                              </p>
                            </div>
                          ) : (
                            <p className="text-sm text-gray-800">
                              {line.selected?.name}
                            </p>
                          )}
                          {line.saleVariations && (
                            <p className="text-xs text-gray-500">
                              Marca e cor na venda: {line.saleVariations.length}{' '}
                              opções
                            </p>
                          )}
                        </TableCell>
                        <TableCell>
                          {line.mode === 'LIST' ? (
                            '-'
                          ) : (
                            <>
                              <p className="text-sm">
                                {line.formula === 'EQUAL_TIME' ||
                                line.formula === 'PER_TIME'
                                  ? rules.timeFieldDefault
                                    ? `tempo informado (${amount(rules.timeFieldDefault, 'min')})`
                                    : `tempo padrão ${amount(line.effective.perUnit, 'min')}`
                                  : amount(
                                      line.effective.perUnit,
                                      unit,
                                      line.timePrecision,
                                    )}
                              </p>
                              {(line.effective.lossPercent > 0 ||
                                line.effective.minimum !== null) && (
                                <p className="text-xs text-gray">
                                  {[
                                    line.effective.lossPercent > 0
                                      ? `+${num(line.effective.lossPercent, 1)}% de perda`
                                      : null,
                                    line.effective.minimum !== null
                                      ? `mínimo ${amount(line.effective.minimum, unit, line.timePrecision)}`
                                      : null,
                                  ]
                                    .filter(Boolean)
                                    .join(' · ')}
                                </p>
                              )}
                              {line.effective.own && (
                                <p className="text-xs text-brand-700">
                                  desta opção
                                </p>
                              )}
                              {/* Pessoas multiplicam o tempo (IP-13) */}
                              {line.kind === 'LABOR' &&
                                (line.people || 1) > 1 && (
                                  <p className="text-xs text-gray">
                                    × {line.people} pessoas
                                  </p>
                                )}
                            </>
                          )}
                        </TableCell>
                        <TableCell className="text-sm text-gray">
                          {line.mode === 'LIST'
                            ? 'Informado na venda'
                            : formulaLabel(line.formula, line.fieldName)}
                          {line.mode !== 'LIST' &&
                            formulaInputs[line.formula]?.length > 0 && (
                              <span className="mt-1 flex flex-wrap gap-1">
                                {formulaInputs[line.formula].map((input) => (
                                  <span
                                    key={input}
                                    className={cn(
                                      'rounded px-1.5 py-0.5 text-xs',
                                      zeroInput(input, block, line)
                                        ? 'bg-error-50 text-error-700'
                                        : 'bg-gray-100 text-gray-600',
                                    )}
                                  >
                                    {input === 'campo extra'
                                      ? line.fieldName || 'campo'
                                      : input}
                                  </span>
                                ))}
                              </span>
                            )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right text-sm">
                          {line.quantity === null
                            ? '-'
                            : amount(line.quantity, unit, line.timePrecision)}
                          {line.minimumApplied && (
                            <span className="block text-xs text-warning-700">
                              mínimo aplicado
                            </span>
                          )}
                        </TableCell>
                        <TableCell
                          numeric
                          className="whitespace-nowrap text-sm font-medium"
                        >
                          <PermissionGate
                            permissions={['values:values:view']}
                            fallback={<span>•••</span>}
                          >
                            {money(line.cost)}
                          </PermissionGate>
                        </TableCell>
                        <TableCell
                          numeric
                          className="whitespace-nowrap text-sm font-medium text-success-700"
                        >
                          <PermissionGate
                            permissions={['values:values:view']}
                            fallback={<span>•••</span>}
                          >
                            {money(line.sale)}
                          </PermissionGate>
                        </TableCell>
                        <TableCell>
                          <PermissionGate permissions={EDIT}>
                            <div className="flex justify-end gap-1">
                              {line.mode !== 'LIST' && (
                                <ActionButton
                                  Icon={IconPencil}
                                  variant="neutralGhost"
                                  tooltip={`Ajustar ${line.name.toLowerCase()}`}
                                  onClick={() =>
                                    setDialog({ kind: 'line', lineId: line.id })
                                  }
                                />
                              )}
                              {line.mode !== 'SINGLE' && (
                                <ActionButton
                                  Icon={IconListDetails}
                                  variant="neutralGhost"
                                  tooltip="Opções da linha"
                                  onClick={() =>
                                    setDialog({
                                      kind: 'options',
                                      lineId: line.id,
                                    })
                                  }
                                />
                              )}
                              <ActionButton
                                Icon={IconTrash}
                                variant="errorGhost"
                                tooltip={`Remover ${line.name.toLowerCase()}`}
                                onClick={() => removeLine(line)}
                              />
                            </div>
                          </PermissionGate>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
              {/* Fórmulas do processo (IP-2, 05/10/2026): recurso avançado,
                  como no produto. A porta de entrada é "Nova fórmula…" no
                  tipo de cálculo da linha; a lista aparece depois da
                  primeira */}
              {detail.formulas.length > 0 && (
                <div className="px-6 pt-4">
                  <ProductFormulas
                    bare
                    title="Fórmulas do processo"
                    description="Quando nenhum tipo de cálculo pronto serve, escreva a conta: ela lê as medidas, a quantidade e os campos do orçamento deste processo e passa a aparecer nos tipos de cálculo das linhas. O produto que incluir o processo recebe a fórmula junto."
                    productId={hostId}
                    fields={detail.fields}
                    formulas={detail.formulas}
                    lineRefs={Object.keys(lineRefs)}
                    testVars={testVars}
                    onSaved={refresh}
                  />
                </div>
              )}
              {/* Com o custo montado, como cobra e por quanto (Maicol,
                  31/12/2026): antes vinha antes dos recursos */}
              <div className="border-t border-gray-100 px-6 py-5">
                <section className="space-y-3">
                  <p className="type-eyebrow text-gray-500">Na venda</p>
                  <ProcessSaleFields
                    processId={id}
                    processName={block.name}
                    sector={block.sector}
                    followsItem={rules.followsBase}
                    complement={detail.complement ?? null}
                    composed={block.lines.length > 0}
                    cost={block.cost}
                    suggested={block.sale}
                    // Os valores são por unidade só na medida de 1 × 1 m
                    unitMeasure={
                      block.measure.quantity === 1 &&
                      block.measure.width === 1 &&
                      block.measure.height === 1
                    }
                    onChanged={refresh}
                    onClosedPrice={() => setClosedOpen(true)}
                    // No diálogo o quadro tem o Salvar dele
                    onPriceHandle={embedded ? undefined : setPriceHandle}
                    onPriceMode={(byComposition) =>
                      run(
                        setComplementApproval({
                          processId: id,
                          approved: byComposition,
                        }),
                        byComposition
                          ? 'O preço passa a sair da composição'
                          : 'O preço volta a ser o tabelado',
                      )
                    }
                  />
                  <PermissionGate
                    permissions={EDIT}
                    fallback={
                      <p className="text-sm text-gray">{measureText}</p>
                    }
                  >
                    <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-3">
                      <SelectBasic
                        name="process-quantity"
                        label="Quantidade"
                        className="w-full"
                        labelSuffix={
                          <InfoHint title="Quantidade">
                            <p>
                              Escolha Uma unidade quando o processo entra uma
                              vez em cada peça.
                            </p>
                            <p>
                              Escolha O vendedor informa quando a quantidade é
                              digitada na venda.
                            </p>
                          </InfoHint>
                        }
                        options={(
                          Object.keys(quantityShort) as QuantityMode[]
                        ).map((key) => ({
                          value: key,
                          label: quantityShort[key],
                        }))}
                        value={rules.quantityMode}
                        onChange={(value) =>
                          value !== rules.quantityMode &&
                          saveStage({ quantityMode: value as QuantityMode })
                        }
                      />
                      <SelectBasic
                        name="process-follows"
                        label="Em relação ao item"
                        className="w-full"
                        labelSuffix={
                          <InfoHint title="Em relação ao item">
                            <p>
                              Escolha Em cada peça quando o processo se repete
                              em cada peça do item, como um acabamento.
                            </p>
                            <p>
                              Escolha Uma vez só quando ele é feito uma vez no
                              pedido, como a criação da arte.
                            </p>
                          </InfoHint>
                        }
                        options={[
                          { value: 'FOLLOWS', label: 'Em cada peça' },
                          { value: 'ONCE', label: 'Uma vez só' },
                        ]}
                        value={rules.followsBase ? 'FOLLOWS' : 'ONCE'}
                        onChange={(value) => {
                          const follows = value === 'FOLLOWS'
                          if (follows === rules.followsBase) return
                          saveStage({ followsBase: follows })
                          // O cadastro de venda acompanha: é a mesma regra
                          if (detail.complement) {
                            setComplementFollows({
                              id: detail.complement.productId,
                              followsItem: follows,
                            })
                          }
                        }}
                      />
                      <SelectBasic
                        name="process-dimension"
                        label="Medida"
                        className="w-full"
                        labelSuffix={
                          <InfoHint title="Medida">
                            <p>
                              Escolha de onde vem a medida deste processo na
                              venda: sem medida, digitada pelo vendedor ou fixa.
                            </p>
                          </InfoHint>
                        }
                        options={dimensionRuleOptions
                          // A medida da base é dada pela posição no
                          // produto, não pelo processo (03/10/2026): só
                          // aparece quando já é a que está gravada
                          .filter(
                            (option) =>
                              option.value !== 'SAME_AS_PARENT' ||
                              rules.dimension === 'SAME_AS_PARENT',
                          )}
                        value={rules.dimension}
                        onChange={(value) =>
                          value !== rules.dimension &&
                          saveStage({ dimension: value as DimensionRule })
                        }
                      />
                    </div>
                  </PermissionGate>
                </section>
              </div>
            </CardContent>
            {hasProduction && block.setupMinutes > 0 && (
              <CardFooter className="text-sm text-gray">
                Preparo: {amount(block.setupMinutes, 'min')}, uma vez por pedido
              </CardFooter>
            )}
          </Card>
        )}

        {/* 4. Onde o processo está: os produtos acompanham a montagem (CP-21) */}
        {show('usage') && (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-1.5">
                <CardTitle>Usado em</CardTitle>
                <RiskHint title="Mudar o processo muda os produtos">
                  <p>
                    Os produtos acompanham este processo: mudar a montagem aqui
                    muda todos eles. O que cada produto ajustou só para ele
                    continua como está, e os orçamentos já feitos não mudam.
                  </p>
                </RiskHint>
              </div>
            </CardHeader>
            <CardContent className="px-6 pb-6">
              {detail.usedIn.length ? (
                <div className="flex flex-wrap gap-2">
                  {detail.usedIn.map((item) =>
                    // Só oferecido no pedido: sem a etapa, sem o atalho
                    item.offered ? (
                      <span
                        key={item.productId}
                        className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-700"
                      >
                        {item.name}
                        <span className="text-gray">
                          {' '}
                          · oferecido no pedido
                        </span>
                      </span>
                    ) : (
                      <Link
                        key={item.productId}
                        href={`/configuracoes/produtos/${item.productId}/composicao`}
                        className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-700 hover:border-brand-300 hover:bg-brand-25"
                      >
                        {item.name}
                      </Link>
                    ),
                  )}
                </div>
              ) : (
                <p className="text-sm text-gray">
                  Nenhum produto usa este processo ainda.
                </p>
              )}
            </CardContent>
          </Card>
        )}

        {/* 5. Etapas anteriores e seguintes (FL-7): sugestões marcadas à
            mão, num par guardado uma vez e editável dos dois lados. Nada é
            bloqueado: o não marcado fica em "ver todos". Os dois lados com
            o mesmo tipo de nome e só o marcado na lista (28/10/2026) */}
        {show('steps') && (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-1.5">
                <CardTitle>Etapas anteriores e seguintes</CardTitle>
                <InfoHint title="Etapas anteriores e seguintes">
                  <p>
                    São sugestões, não uma ordem obrigatória. Ao montar um
                    produto, &quot;+ etapa seguinte&quot; mostra primeiro o que
                    está marcado aqui; o resto fica em &quot;ver todos&quot;.
                    Marcar de um lado aparece no outro. Sem marcação, valem os
                    acabamentos do mesmo setor.
                  </p>
                  <p>
                    Exemplos: a dupla face vem depois do adesivo, do PVC e do
                    ACM; depois da impressão vêm o refile e a laminação.
                  </p>
                </InfoHint>
              </div>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-6 px-6 pb-6 lg:grid-cols-2">
              <UsualStepsPicker
                label="Etapas anteriores"
                help="Processos que costumam vir antes deste."
                items={usualRes?.data?.before}
                canEdit={canEdit}
                onToggle={(otherId, usual) =>
                  toggleUsual('before', otherId, usual)
                }
              />
              <UsualStepsPicker
                label="Etapas seguintes"
                help="Processos que costumam vir depois deste."
                items={usualRes?.data?.after}
                canEdit={canEdit}
                onToggle={(otherId, usual) =>
                  toggleUsual('after', otherId, usual)
                }
              />
            </CardContent>
          </Card>
        )}
        {/* Rodapé da página, como na composição do produto (PAD-5): Salvar
            grava o card Processo e volta para a lista; Fechar avisa se
            houver pendência. No diálogo o rodapé é o dele */}
        {!embedded && (
          <Card className="sticky bottom-0 z-10 max-sm:-bottom-20">
            <CardContent className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
              <p className="inline-flex items-center gap-1.5 text-sm text-gray">
                <IconClock size={ICON_SIZE.sm} aria-hidden="true" />
                {pendingPrice
                  ? 'Preço ainda não salvo. As linhas já estão gravadas.'
                  : metaChanged
                    ? 'O card Processo ainda não foi salvo. As linhas já estão gravadas.'
                    : savedAt
                      ? `Salvo automaticamente às ${savedAt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
                      : 'As linhas gravam a cada alteração'}
              </p>
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="neutralOutline"
                  onClick={closePage}
                >
                  Fechar
                </Button>
                <PermissionGate permissions={EDIT}>
                  <Button
                    type="button"
                    RightIcon={IconCircleCheck}
                    onClick={savePage}
                  >
                    Salvar
                  </Button>
                </PermissionGate>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* No diálogo do processo a simulação fica separada da composição:
          abre pelo "Simular" ao lado das abas (28/10/2026) */}
      {embedded && show('resources') && (
        <Dialog
          open={!!simulationOpen}
          onOpenChange={(open) => onSimulationOpenChange?.(open)}
        >
          <DialogContent className="sm:max-w-[640px]">
            <DialogHeader>
              <DialogTitle>Simulação · {block.name}</DialogTitle>
              <DialogDescription>
                Confira o consumo numa medida. Não grava nada.
              </DialogDescription>
            </DialogHeader>
            <DialogBody>{simulation}</DialogBody>
          </DialogContent>
        </Dialog>
      )}
      <NewLineDialog
        block={dialog?.kind === 'newLine' ? block : undefined}
        initialKind={dialog?.kind === 'newLine' ? dialog.lineKind : undefined}
        resources={resourcesRes?.data?.resources || []}
        fields={detail.fields}
        formulas={detail.formulas}
        lineRefs={Object.keys(lineRefs)}
        testVars={testVars}
        onCreateFormula={createFormula}
        onCreateField={createField}
        onOpenChange={() => setDialog(null)}
        onSave={(values) => {
          setDialog(null)
          run(
            addProcessLine({ hostId, values }),
            'Recurso acrescentado ao processo',
          )
        }}
      />
      <LineDialog
        line={dialog?.kind === 'line' ? lineOf(dialog.lineId) : undefined}
        fields={detail.fields}
        formulas={detail.formulas}
        lineRefs={Object.keys(lineRefs)}
        testVars={testVars}
        onCreateFormula={createFormula}
        onCreateField={createField}
        ownStage
        onOpenChange={() => setDialog(null)}
        onSave={(values) => {
          if (dialog?.kind !== 'line') return
          const lineId = dialog.lineId
          setDialog(null)
          run(updateProcessLine({ hostId, lineId, values }), 'Recurso ajustado')
        }}
      />
      <OptionsDialog
        line={dialog?.kind === 'options' ? lineOf(dialog.lineId) : undefined}
        resources={resourcesRes?.data?.resources || []}
        onOpenChange={() => setDialog(null)}
        onAdd={async (values) => {
          if (dialog?.kind !== 'options') return false
          const res = await addProcessLineOption({
            hostId,
            lineId: dialog.lineId,
            ...values,
          })
          if (!res.success) {
            toast.error(res.message)
            return false
          }
          toast.success('Opção acrescentada')
          await refresh()
          return true
        }}
        onRemove={(optionId) => {
          if (dialog?.kind !== 'options') return
          run(
            removeProcessLineOption({
              hostId,
              lineId: dialog.lineId,
              optionId,
            }),
            'Opção removida',
          )
        }}
      />
    </TooltipProvider>
  )
}
