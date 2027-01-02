'use client'

// Os diálogos do montador: adicionar etapa, ajustar a linha e as regras de
// venda do processo dentro do produto.

// React
import { InfoHint } from '@/components/common/InfoHint'
import { useEffect, useRef, useState } from 'react'
import { useTaskTypeOptions } from '@/hooks/useTaskTypeOptions'

// Next
import Link from 'next/link'
import { useQueryClient } from '@tanstack/react-query'
import { NewMaterialModal } from '@/app/(app-sidebar)/configuracoes/produtos/materiais/components/NewMaterial'

// UI
import {
  Dialog,
  DialogBody,
  DialogTitle,
  DialogFooter,
  DialogHeader,
  DialogContent,
  DialogDescription,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { TypedNumberInput } from '@/components/common/TypedNumberInput'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { SelectBasic } from '@/components/common/form/FormSelect'
import {
  DurationInput,
  formatDuration,
} from '@/components/common/DurationInput'

// Types
import {
  lineModeObj,
  quantityModeObj,
  type QuoteField,
  type ProductFormula,
  type LineMode,
  type NewLineValues,
  type TimePrecision,
  type AssemblyResource,
  type SaleRules,
  type QuantityMode,
  type ComputedLine,
  type ComputedBlock,
  type ProcessCatalogItem,
} from '../assembly'
import type {
  FormulaKey,
  ResourceKind,
  DimensionRule,
} from '@/app/(app-sidebar)/configuracoes/produtos/processos/types'

// Hooks / Store / Consts
import {
  resourceKindObj,
  formulaHelp,
  formulaUsesField,
  formulaOptionsFor,
  formulaChoiceValue,
  parseFormulaChoice,
  resourceKindOptions,
  dimensionRuleOptions,
  NEW_FIELD,
  otherFormulaOptions,
} from '@/consts/processes'
import { NewFieldPrompt, type NewFieldValues } from './NewFieldPrompt'

// Icons
import {
  IconPlus,
  IconTrash,
  IconSearch,
  IconChevronDown,
} from '@tabler/icons-react'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { ICON_SIZE } from '@/components/ui/icon'

// Utils
import { cn } from '@/lib/utils'
import { evaluateFormula, MEASURE_NAMES } from '@/lib/formula'

const toOptions = <K extends string>(obj: { [key in K]: string }) =>
  (Object.keys(obj) as K[]).map((value) => ({ value, label: obj[value] }))

/* ---------------------------------------------------------------------------
 * Adicionar etapa — por setor, ou acabamento filtrado pela base (MS-2)
 * ------------------------------------------------------------------------- */

export function AddBlockDialog({
  open,
  allowOwn = true,
  onOpenChange,
  title,
  description,
  processes,
  onCreate,
  onPick,
}: {
  open: boolean
  // Na variação só entra processo cadastrado: a etapa só dela sai inteira
  allowOwn?: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  processes: ProcessCatalogItem[]
  // A etapa montada no próprio produto: o caminho normal
  onCreate: (name: string) => void
  // Incluir um processo já cadastrado: a alternativa
  onPick: (processId: string) => void
}) {
  const [name, setName] = useState('')

  useEffect(() => {
    if (open) setName('')
  }, [open])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <div className="flex items-center gap-4">
            <div>
              <DialogTitle>{title}</DialogTitle>
              <DialogDescription>{description}</DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <DialogBody className="space-y-5">
          {allowOwn && (
            <form
              className="space-y-2"
              onSubmit={(event) => {
                event.preventDefault()
                if (name.trim()) onCreate(name)
              }}
            >
              <Label htmlFor="own-block-name">Nome da etapa</Label>
              <div className="flex gap-2">
                <Input
                  id="own-block-name"
                  autoFocus
                  placeholder="Ex.: Impressão da lona, Solda da estrutura"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
                <Button type="submit" disabled={!name.trim()}>
                  Criar
                </Button>
              </div>
              <p className="text-sm text-gray">
                Depois de criada, acrescente os recursos e o tempo que o setor
                usa nela.
              </p>
            </form>
          )}

          {processes.length > 0 && (
            <div
              className={cn(
                'space-y-2',
                allowOwn && 'border-t border-gray-200 pt-4',
              )}
            >
              <p className="text-sm font-medium text-gray-800">
                {allowOwn
                  ? 'Ou inclua um processo já cadastrado'
                  : 'Escolha o processo'}
              </p>
              {processes.map((process) => (
                <button
                  key={process.id}
                  type="button"
                  onClick={() => onPick(process.id)}
                  className="flex w-full items-center justify-between rounded-lg border border-gray-200 px-4 py-3 text-left hover:border-brand-300 hover:bg-brand-25"
                >
                  <span className="font-medium text-gray-800">
                    {process.name}
                  </span>
                  <span className="text-sm text-gray">{process.sector}</span>
                </button>
              ))}
            </div>
          )}
          {!allowOwn && !processes.length && (
            <p className="text-sm text-gray">
              Nenhum processo cadastrado para este setor.
            </p>
          )}
        </DialogBody>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/* ---------------------------------------------------------------------------
 * Nova linha da etapa: um recurso, uma escolha entre recursos ou uma lista
 * para o vendedor preencher (IP-21)
 * ------------------------------------------------------------------------- */

const NEW_FORMULA = '__new_formula__'

/* ---------------------------------------------------------------------------
 * Fórmula do produto (IP-2, 03/10/2026): a conta escrita por quem monta,
 * lendo medidas, tempo e os campos do orçamento deste produto. Só vale
 * neste produto; para reaproveitar, copia-se a composição
 * ------------------------------------------------------------------------- */

export type FormulaValues = { name: string; expression: string }

export function FormulaDialog({
  open,
  initial,
  fields,
  lineRefs = [],
  testVars,
  onOpenChange,
  onSave,
}: {
  open: boolean
  initial?: FormulaValues
  fields: QuoteField[]
  // As referências do material das outras linhas ("montante · X"), quando
  // o material tem perfil ou chapa (MT-10.1)
  lineRefs?: string[]
  // Os valores da medida padrão e dos campos, para o teste ao vivo
  testVars: { [name: string]: number }
  onOpenChange: (open: boolean) => void
  onSave: (values: FormulaValues) => Promise<boolean> | boolean
}) {
  const [values, setValues] = useState<FormulaValues>({
    name: '',
    expression: '',
  })
  const [saving, setSaving] = useState(false)
  const areaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (open) setValues(initial || { name: '', expression: '' })
  }, [open, initial])

  const test = evaluateFormula(values.expression, testVars)

  // Insere no lugar do cursor, com espaços em volta
  const insert = (text: string) => {
    const area = areaRef.current
    const current = values.expression
    const start = area?.selectionStart ?? current.length
    const end = area?.selectionEnd ?? current.length
    const piece = `${start > 0 && !/\s$/.test(current.slice(0, start)) ? ' ' : ''}${text}${/^\s/.test(current.slice(end)) ? '' : ' '}`
    const next = current.slice(0, start) + piece + current.slice(end)
    setValues((state) => ({ ...state, expression: next }))
    requestAnimationFrame(() => {
      area?.focus()
      const position = start + piece.length
      area?.setSelectionRange(position, position)
    })
  }

  const chip = (label: string, text = label) => (
    <Button
      key={text}
      type="button"
      size="sm"
      variant="neutralOutline"
      onClick={() => insert(text)}
    >
      {label}
    </Button>
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[640px]">
        <DialogHeader>
          <div className="flex items-center gap-4">
            <div>
              <DialogTitle>
                {initial ? 'Ajustar fórmula' : 'Nova fórmula do produto'}
              </DialogTitle>
              <DialogDescription>
                A conta que dá a quantidade do recurso. Vale só neste produto e
                entra na lista de tipos de cálculo das linhas dele. O resultado
                é multiplicado pelo consumo da linha.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <DialogBody className="space-y-4">
          <div className="flex flex-col">
            <Label htmlFor="formula-name" className="mb-2">
              Nome
            </Label>
            <Input
              id="formula-name"
              autoComplete="off"
              placeholder="Ex.: Travessa descontando os montantes"
              value={values.name}
              onChange={(event) =>
                setValues((state) => ({ ...state, name: event.target.value }))
              }
            />
          </div>
          <div className="flex flex-col">
            <Label htmlFor="formula-expression" className="mb-2">
              Fórmula
            </Label>
            <Textarea
              id="formula-expression"
              ref={areaRef}
              autoComplete="off"
              spellCheck={false}
              rows={3}
              className="font-mono"
              placeholder="Ex.: (largura − 0,05) × nr de travessas × quantidade"
              value={values.expression}
              onChange={(event) =>
                setValues((state) => ({
                  ...state,
                  expression: event.target.value,
                }))
              }
            />
          </div>
          <div className="space-y-2">
            <p className="type-eyebrow">Medidas do item</p>
            <div className="flex flex-wrap gap-1.5">
              {MEASURE_NAMES.map((name) => chip(name))}
            </div>
            {fields.length > 0 && (
              <>
                <p className="type-eyebrow pt-1">Campos do orçamento</p>
                <div className="flex flex-wrap gap-1.5">
                  {fields.map((field) => chip(field.name))}
                </div>
              </>
            )}
            {lineRefs.length > 0 && (
              <>
                <p className="type-eyebrow pt-1">Material das outras linhas</p>
                <div className="flex flex-wrap gap-1.5">
                  {lineRefs.map((ref) => chip(ref))}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-gray">
                  Sobre X, Y e peso
                  <InfoHint title="X, Y e peso na fórmula">
                    <p>
                      X e Y são os lados do perfil escolhido na linha, em
                      metros. O peso é por unidade de venda do material.
                    </p>
                    <p>
                      Se o vendedor trocar o material no orçamento, a fórmula
                      usa as medidas do novo material.
                    </p>
                  </InfoHint>
                </div>
              </>
            )}
            <p className="type-eyebrow pt-1">Operações</p>
            <div className="flex flex-wrap gap-1.5">
              {chip('+')}
              {chip('−', '-')}
              {chip('×', '×')}
              {chip('÷', '÷')}
              {chip('( )', '(')}
              {chip('arredondar para cima', 'cima(')}
              {chip('arredondar para baixo', 'baixo(')}
            </div>
          </div>
          <div
            className={cn(
              'rounded-lg border px-4 py-3 text-sm',
              test.error
                ? 'border-error-200 bg-error-25 text-error-700'
                : 'border-success-200 bg-success-25 text-success-800',
            )}
          >
            {test.error
              ? test.error
              : `Com a medida padrão deste produto, a fórmula dá ${test.value?.toLocaleString('pt-BR', { maximumFractionDigits: 3 })}.`}
          </div>
        </DialogBody>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={!values.name.trim() || !!test.error || saving}
            isLoading={saving}
            onClick={async () => {
              setSaving(true)
              const done = await onSave({
                name: values.name.trim(),
                expression: values.expression.trim(),
              })
              setSaving(false)
              if (done) onOpenChange(false)
            }}
          >
            {initial ? 'Salvar fórmula' : 'Criar fórmula'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// O formato do tempo da linha (20/11/2026): hh:mm:ss por padrão; a linha
// que não precisa de segundos (ou de minutos) pede menos. Fica discreto, ao
// lado do rótulo: é configuração, o orçamento só usa
function TimePrecisionPicker({
  value,
  onChange,
}: {
  value?: TimePrecision
  onChange: (value: TimePrecision) => void
}) {
  // Revisão visual (rodada de 24/11/2026, item 1): um chip cinza com a seta,
  // para se ler como seletor; antes era só o texto claro, sem borda
  return (
    <span className="relative inline-flex items-center">
      <select
        aria-label="Formato do tempo"
        title="Formato do tempo"
        className="h-6 cursor-pointer appearance-none rounded-md border border-gray-200 bg-gray-50 py-0 pl-2 pr-6 text-xs tabular-nums text-gray-600 transition-colors hover:border-gray-300 hover:text-gray-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
        value={value ?? 'hms'}
        onChange={(event) => onChange(event.target.value as TimePrecision)}
      >
        <option value="hms">hh:mm:ss</option>
        <option value="hm">hh:mm</option>
        <option value="h">hh</option>
      </select>
      <IconChevronDown
        size={ICON_SIZE.sm}
        aria-hidden="true"
        className="pointer-events-none absolute right-1.5 text-gray-400"
      />
    </span>
  )
}

// Os tipos de material, com os nomes da lista de Materiais
const MATERIAL_TYPES: { value: string; label: string }[] = [
  { value: 'papel', label: 'Papéis' },
  { value: 'chapa', label: 'Chapas e bobinas' },
  { value: 'perfil', label: 'Perfis e barras' },
  { value: 'outros', label: 'Outros' },
]

const emptyLine = (kind: ResourceKind): NewLineValues => ({
  name: '',
  kind,
  mode: 'SINGLE',
  optionIds: [],
  perUnit: 1,
  formula: 'PER_UNIT',
  lossPercent: 0,
  minimum: null,
  optional: false,
  optionalDefault: true,
  fieldName: '',
  fieldDefault: 0,
  people: 1,
})

// O recurso por m² já entra calculado pela área (29/12/2026): em "Unidade",
// uma lona de 3 m² custava 1 m², sem aviso. Nas outras unidades o cálculo
// depende do uso (metro pode ser perímetro ou largura) e fica com a pessoa
const defaultFormula = (unit?: string): FormulaKey =>
  unit === 'm²' ? 'PER_AREA' : 'PER_UNIT'

// Pessoas na mão de obra (IP-13, decidido em 05/10/2026): quantas trabalham
// ao mesmo tempo. Multiplica o tempo da linha: duas pessoas por 30 minutos
// são 60 minutos de mão de obra. Inteiro, padrão 1
function PeopleField({
  id,
  value,
  onChange,
}: {
  id: string
  value: number
  onChange: (people: number) => void
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>Pessoas</Label>
      <Input
        id={id}
        type="number"
        min={1}
        step="1"
        inputMode="numeric"
        value={value}
        onChange={(event) =>
          onChange(Math.max(1, Math.round(Number(event.target.value) || 1)))
        }
      />
    </div>
  )
}

// Opcional é escolha do vendedor (a cantoneira do quadro com lona); linha sem
// recurso é outra coisa — erro de cadastro, que o sistema não deixa criar
function OptionalFields({
  optional,
  optionalDefault,
  onChange,
}: {
  optional: boolean
  optionalDefault: boolean
  onChange: (values: { optional: boolean; optionalDefault: boolean }) => void
}) {
  return (
    <div className="space-y-3 rounded-lg border border-gray-200 p-4">
      {/* O interruptor vem antes do texto (pedido do time, 03/10/2026) */}
      <label className="flex items-start gap-3">
        <Switch
          className="mt-0.5"
          checked={optional}
          onCheckedChange={(checked) =>
            onChange({ optional: checked, optionalDefault })
          }
          aria-label="Marcar como item opcional"
        />
        <span>
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-medium text-gray-800">
              Marcar como item opcional
            </span>
            <InfoHint title="Item opcional">
              <p>
                O produto pode sair com ou sem este item: no orçamento, o
                vendedor marca se o trabalho leva.
              </p>
              <p>Sem esta opção, o item sempre entra.</p>
            </InfoHint>
          </div>
        </span>
      </label>
      {optional && (
        <label className="flex items-start gap-3">
          <Switch
            className="mt-0.5"
            checked={optionalDefault}
            onCheckedChange={(checked) =>
              onChange({ optional, optionalDefault: checked })
            }
            aria-label="Incluir por padrão"
          />
          <span>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-medium text-gray-800">
                Incluir por padrão
              </span>
              {/* Era "Normalmente vai com" (20/11/2026): o nome diz o que
                  acontece no orçamento */}
              <InfoHint title="Incluir por padrão">
                <p>
                  Sim: o item já entra no orçamento, no custo e no preço
                  sugerido mostrados aqui.
                </p>
                <p>Não: fica de fora e só entra se o vendedor marcar.</p>
              </InfoHint>
            </div>
          </span>
        </label>
      )}
    </div>
  )
}

export function NewLineDialog({
  block,
  resources,
  fields = [],
  formulas = [],
  lineRefs = [],
  testVars = {},
  onCreateFormula,
  onCreateField,
  initialKind = 'LABOR',
  allowPrint = true,
  paperFirst = false,
  takenIds = [],
  onOpenChange,
  onSave,
}: {
  block?: ComputedBlock
  resources: AssemblyResource[]
  // O produto do tipo Gráfica acrescenta os papéis pelo Material (Maicol,
  // 20/12/2026): com a impressora na etapa e sem papel, a lista já abre nos
  // papéis. Os que a etapa já tem não aparecem de novo
  paperFirst?: boolean
  takenIds?: string[]
  // Só o produto do tipo Gráfica tem impressão (19/12/2026); no processo,
  // que serve a vários produtos, o tipo de cálculo continua à vista
  allowPrint?: boolean
  // Os campos do orçamento do produto, para a fórmula que lê um campo
  fields?: QuoteField[]
  // As fórmulas escritas no produto (IP-2) e como criar uma nova daqui
  formulas?: ProductFormula[]
  lineRefs?: string[]
  testVars?: { [name: string]: number }
  onCreateFormula?: (values: FormulaValues) => Promise<string | null>
  // "Outro cálculo" (30/12/2026): cria o campo do orçamento a partir do tipo
  // de cálculo escolhido, sem passar antes por "Campos do orçamento"
  onCreateField?: (values: NewFieldValues) => Promise<boolean>
  // O botão que abriu o diálogo já diz o tipo: Máquina, Material, Mão de
  // obra ou Terceirizado, como no item pronto do legado
  initialKind?: ResourceKind
  onOpenChange: (open: boolean) => void
  onSave: (values: NewLineValues) => void
}) {
  const [search, setSearch] = useState('')
  const [unitFilter, setUnitFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [formulaOpen, setFormulaOpen] = useState(false)
  // O cálculo escolhido em "Outro cálculo", à espera do campo novo
  const [fieldFor, setFieldFor] = useState<FormulaKey | null>(null)
  // O tipo de cálculo acompanha o recurso até a pessoa escolher o dela
  const [formulaChosen, setFormulaChosen] = useState(false)
  const [values, setValues] = useState<NewLineValues>(emptyLine(initialKind))
  // O recurso que falta é cadastrado daqui, sem sair da composição
  // (20/11/2026): o material abre o cadastro por cima; máquina e mão de obra
  // abrem o cadastro numa aba nova, e a lista se atualiza na volta
  const queryClient = useQueryClient()
  const [newMaterialOpen, setNewMaterialOpen] = useState(false)
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [watchReturn, setWatchReturn] = useState(false)
  useEffect(() => {
    if (!watchReturn) return
    const onFocus = () => {
      queryClient.invalidateQueries({ queryKey: ['assembly-resources'] })
      queryClient.invalidateQueries({ queryKey: ['process-resources'] })
      setWatchReturn(false)
    }
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [watchReturn, queryClient])

  useEffect(() => {
    if (block) {
      setValues(emptyLine(initialKind))
      setFormulaChosen(false)
      // Busca e filtro são de uma abertura só: o "m" escolhido no material
      // não pode esconder a mão de obra na próxima
      setSearch('')
      setUnitFilter('')
      setTypeFilter(paperFirst && initialKind === 'MATERIAL' ? 'papel' : '')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [block, initialKind])

  const set = <K extends keyof NewLineValues>(
    key: K,
    value: NewLineValues[K],
  ) => setValues((current) => ({ ...current, [key]: value }))

  // A mão de obra do próprio setor aparece primeiro
  const available = resources
    .filter((item) => item.kind === values.kind && !takenIds.includes(item.id))
    // O material inteiro, com a marca e a cor escolhidas na venda, é um
    // recurso único; na escolha e na lista, cada variação é uma opção
    .filter((item) => values.mode === 'SINGLE' || !item.variationCount)
    .sort((a, b) =>
      a.name.includes(block?.sector || '#')
        ? -1
        : b.name.includes(block?.sector || '#')
          ? 1
          : a.name.localeCompare(b.name),
    )
  const chosen = available.filter((item) => values.optionIds.includes(item.id))
  const unit = chosen[0]?.unit || ''
  // A lista de materiais é grande (03/10/2026): busca por nome e filtro por
  // unidade (un, m², m, kg). O que já foi escolhido continua escolhido mesmo
  // fora do filtro
  const units = Array.from(new Set(available.map((item) => item.unit))).filter(
    Boolean,
  )
  // Filtro só vale se a unidade existe nesta lista
  const activeUnit = units.includes(unitFilter) ? unitFilter : ''
  // O tipo do material, como na lista de Materiais (20/12/2026): na gráfica
  // é o papel; na comunicação visual, a chapa ou a lona; na serralheria, o
  // perfil
  const types = MATERIAL_TYPES.filter((type) =>
    available.some((item) => item.materialType === type.value),
  )
  // No produto do tipo Gráfica não há "Todos": o papel entra sempre pelo
  // tipo Papéis, que já grava a linha do jeito que a tabela precisa
  const typeFallback = allowPrint
    ? (types.find((type) => type.value !== 'papel') ?? types[0])?.value || ''
    : ''
  const activeType =
    values.kind !== 'MATERIAL'
      ? ''
      : types.some((type) => type.value === typeFilter)
        ? typeFilter
        : typeFallback
  // Papel no produto do tipo Gráfica: a pessoa só marca os papéis. O
  // vendedor escolhe um na venda e a quantidade sai das folhas
  const paperPick = allowPrint && activeType === 'papel'
  const visible = available.filter(
    (item) =>
      (!activeUnit || item.unit === activeUnit) &&
      (!activeType || item.materialType === activeType) &&
      item.name.toLowerCase().includes(search.trim().toLowerCase()),
  )
  // Mão de obra é tempo: o consumo e o mínimo entram em h:mm, com o relógio,
  // e não há perda (03/10/2026)
  const isTime = values.kind === 'LABOR' || unit === 'min'
  // A máquina por hora também é tempo, em hh:mm, mas com perda (20/11/2026)
  const hoursUnit = !isTime && unit === 'h'
  const timeField = isTime || hoursUnit
  const list = values.mode === 'LIST'
  const mixedUnits =
    values.mode === 'CHOOSE' && new Set(chosen.map((i) => i.unit)).size > 1

  // No recurso único o nome já vem preenchido com o do recurso escolhido
  // (a lona, a impressora) e a pessoa edita se quiser. Se ela já escreveu
  // um nome seu, a escolha não o apaga
  const toggle = (id: string) => {
    const picked = available.find((item) => item.id === id)
    // Na escolha entre vários, vale a unidade do primeiro marcado
    const first = values.mode === 'SINGLE' ? picked : (chosen[0] ?? picked)
    if (!formulaChosen) set('formula', defaultFormula(first?.unit))
    if (values.mode === 'SINGLE' && !paperPick) {
      const previous = chosen[0]?.name || ''
      const keepsOwnName =
        values.name.trim() !== '' && values.name.trim() !== previous
      setValues((current) => ({
        ...current,
        optionIds: [id],
        name: keepsOwnName ? current.name : picked?.name || current.name,
      }))
      return
    }
    set(
      'optionIds',
      values.optionIds.includes(id)
        ? values.optionIds.filter((item) => item !== id)
        : [...values.optionIds, id],
    )
  }

  // O material cadastrado agora já vem escolhido, assim que a lista o traz
  useEffect(() => {
    if (!pendingId || !available.some((item) => item.id === pendingId)) return
    if (!values.optionIds.includes(pendingId)) toggle(pendingId)
    setSearch('')
    setUnitFilter('')
    setPendingId(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingId, available])

  // Onde se cadastra cada tipo; o terceirizado não vem de um cadastro
  const registerPage: { [kind in ResourceKind]?: string } = {
    MACHINE: '/configuracoes/empresa-e-sistema/patrimonios',
    LABOR: '/configuracoes/empresa-e-sistema/setores',
  }
  const canRegister =
    values.kind === 'MATERIAL' || Boolean(registerPage[values.kind])
  const registerLabel = `Cadastrar ${resourceKindObj[values.kind].toLowerCase()}`
  const register = () => {
    if (values.kind === 'MATERIAL') {
      setNewMaterialOpen(true)
      return
    }
    const page = registerPage[values.kind]
    if (!page) return
    window.open(page, '_blank', 'noopener')
    setWatchReturn(true)
  }

  // No recurso único o nome é o do próprio recurso (a impressora laser); só
  // o grupo de escolha e a lista precisam de um nome seu ("Papel")
  const singleName = values.mode === 'SINGLE' ? chosen[0]?.name || '' : ''
  const finalName = values.name.trim() || singleName
  // A fórmula que lê um campo precisa saber qual
  const usesField = !list && formulaUsesField(values.formula)
  const valid = paperPick
    ? values.optionIds.length > 0
    : finalName &&
      values.optionIds.length > 0 &&
      !mixedUnits &&
      (values.mode !== 'CHOOSE' || values.optionIds.length > 1) &&
      (!usesField || !!values.fieldName?.trim())

  return (
    <Dialog open={!!block} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[640px]">
        <DialogHeader>
          <div className="flex items-center gap-4">
            <div>
              <DialogTitle>
                Acrescentar {resourceKindObj[values.kind].toLowerCase()} ·{' '}
                {block?.name}
              </DialogTitle>
              <DialogDescription>
                O que o setor de {block?.sector.toLowerCase()} usa nesta etapa,
                e como a quantidade é calculada a partir da medida vendida.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <DialogBody className="space-y-4">
          <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
            <div className={paperPick ? 'hidden' : 'flex flex-col'}>
              <Label htmlFor="new-line-title" className="mb-2">
                {values.mode === 'SINGLE'
                  ? 'Nome'
                  : values.mode === 'CHOOSE'
                    ? 'Nome do grupo'
                    : 'Nome da lista'}
              </Label>
              <Input
                id="new-line-title"
                autoComplete="off"
                placeholder={
                  values.mode === 'SINGLE'
                    ? 'Escolha o recurso: o nome vem dele'
                    : values.mode === 'CHOOSE'
                      ? 'Ex.: Papel, Lona, Acabamento'
                      : 'Ex.: Materiais da estrutura'
                }
                value={values.name}
                onChange={(event) => set('name', event.target.value)}
              />
            </div>
            <SelectBasic
              name="new-line-kind"
              label="Tipo de recurso"
              options={resourceKindOptions}
              value={values.kind}
              onChange={(value) => {
                setValues((current) => ({
                  ...current,
                  kind: value as ResourceKind,
                  optionIds: [],
                }))
                setSearch('')
                setUnitFilter('')
              }}
            />
          </div>

          {!paperPick && (
            <>
              <SelectBasic
                name="new-line-mode"
                label="Como funciona"
                options={toOptions(lineModeObj)}
                value={values.mode}
                onChange={(value) =>
                  setValues((current) => ({
                    ...current,
                    mode: value as LineMode,
                    optionIds:
                      value === 'SINGLE'
                        ? current.optionIds.slice(0, 1)
                        : current.optionIds,
                  }))
                }
              />
              <p className="-mt-2 text-sm text-gray">
                {values.mode === 'SINGLE'
                  ? 'Um recurso, sempre o mesmo: a impressora, a lona, a hora do setor.'
                  : values.mode === 'CHOOSE'
                    ? 'Um grupo com várias opções de mesma unidade, e o vendedor escolhe uma no orçamento: o grupo "Papel" com couché 150 g, couché 300 g e offset 90 g. Entra no custo só a escolhida.'
                    : 'O vendedor informa no orçamento quanto usou de cada item (o metalon de uma base de ACM).'}
              </p>
            </>
          )}

          <div className="space-y-2">
            <Label>
              {paperPick
                ? 'Papéis'
                : values.mode === 'SINGLE'
                  ? 'Recurso'
                  : 'Recursos'}
            </Label>
            {types.length > 1 && values.kind === 'MATERIAL' && (
              <div
                role="group"
                aria-label="Tipo de material"
                className="flex flex-wrap items-center gap-1"
              >
                <span className="mr-1 text-sm text-gray-500">Tipo</span>
                {[
                  ...(allowPrint ? [] : [{ value: '', label: 'Todos' }]),
                  ...types,
                ].map((type) => (
                  <Button
                    key={type.value || 'all'}
                    type="button"
                    size="sm"
                    variant={
                      activeType === type.value ? 'default' : 'neutralOutline'
                    }
                    aria-pressed={activeType === type.value}
                    onClick={() => {
                      setTypeFilter(type.value)
                      // A escolha de um tipo não vale para o outro
                      set('optionIds', [])
                    }}
                  >
                    {type.label}
                  </Button>
                ))}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <Input
                aria-label="Buscar recurso"
                autoComplete="off"
                placeholder="Buscar pelo nome"
                className="min-w-[200px] flex-1"
                startAdornment={
                  <IconSearch size={ICON_SIZE.sm} aria-hidden="true" />
                }
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              {units.length > 1 && (
                <div className="flex flex-wrap gap-1">
                  {['', ...units].map((item) => (
                    <Button
                      key={item || 'all'}
                      type="button"
                      size="sm"
                      variant={
                        activeUnit === item ? 'default' : 'neutralOutline'
                      }
                      onClick={() => setUnitFilter(item)}
                    >
                      {item || 'Todas'}
                    </Button>
                  ))}
                </div>
              )}
              {canRegister && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        size="sm"
                        variant="neutralOutline"
                        aria-label={registerLabel}
                        onClick={register}
                      >
                        <IconPlus size={ICON_SIZE.sm} aria-hidden="true" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      {values.kind === 'MATERIAL'
                        ? registerLabel
                        : `${registerLabel} (abre em outra aba)`}
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </div>
            <div className="max-h-[240px] space-y-1 overflow-y-auto rounded-lg border border-gray-200 p-2">
              {visible.length ? (
                visible.map((item) => (
                  <label
                    key={item.id}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2 hover:bg-gray-50"
                  >
                    <span className="flex items-center gap-3">
                      <input
                        type={
                          values.mode === 'SINGLE' && !paperPick
                            ? 'radio'
                            : 'checkbox'
                        }
                        name="new-line-resource"
                        className="accent-brand-600"
                        checked={values.optionIds.includes(item.id)}
                        onChange={() => toggle(item.id)}
                      />
                      <span className="text-sm text-gray-800">
                        {item.name}
                        {!!item.variationCount && (
                          <span className="block text-xs text-gray">
                            O vendedor escolhe a marca e a cor na venda
                          </span>
                        )}
                      </span>
                    </span>
                    <span className="text-sm text-gray">{item.unit}</span>
                  </label>
                ))
              ) : (
                <div className="space-y-2 p-2">
                  <p className="text-sm text-gray">
                    {available.length
                      ? 'Nenhum recurso com essa busca. Limpe a busca ou o filtro.'
                      : 'Nenhum recurso deste tipo na Base de custos.'}
                  </p>
                  {canRegister && (
                    <Button
                      type="button"
                      size="sm"
                      variant="link"
                      className="h-auto px-0"
                      LeftIcon={IconPlus}
                      onClick={register}
                    >
                      {search.trim()
                        ? `${registerLabel} "${search.trim()}"`
                        : registerLabel}
                    </Button>
                  )}
                </div>
              )}
            </div>
            {chosen.length > 0 && visible.length < available.length && (
              <p className="text-xs text-gray">
                {chosen.length === 1
                  ? `Escolhido: ${chosen[0].name}`
                  : `${chosen.length} escolhidos`}
                {' · '}mostrando {visible.length} de {available.length}
              </p>
            )}
            {mixedUnits && (
              <p className="text-sm text-error-700">
                As opções de uma escolha precisam ter a mesma unidade.
              </p>
            )}
          </div>

          {paperPick && (
            <p className="text-sm text-gray">
              O vendedor escolhe um destes papéis na venda. Cada papel entra na
              tabela de papel e cores deste produto.
            </p>
          )}
          {!list && !paperPick && (
            <>
              {/* O campo do orçamento entra pelo nome no tipo de cálculo
                  ("Perímetro ÷ distância entre ilhoses") e, no fim, as
                  fórmulas escritas neste produto e "Nova fórmula…" (IP-2) */}
              <SelectBasic
                name="new-line-formula"
                label="Tipo de cálculo"
                options={[
                  // A impressão entra uma vez (18/12/2026): pela configuração
                  // escolhida o servidor acerta cor ou preto e cria a outra
                  ...formulaOptionsFor(fields, formulas)
                    .filter(
                      (option) =>
                        option.value !== 'PRINT_BLACK' &&
                        (allowPrint || option.value !== 'PRINT_COLOR'),
                    )
                    .map((option) =>
                      option.value === 'PRINT_COLOR'
                        ? { ...option, label: 'Prints da folha' }
                        : option,
                    ),
                  ...(onCreateField ? otherFormulaOptions() : []),
                  ...(onCreateFormula
                    ? [
                        {
                          value: NEW_FORMULA,
                          label: 'Nova fórmula…',
                          group: '',
                        },
                      ]
                    : []),
                ]}
                value={formulaChoiceValue(
                  values.formula,
                  values.fieldName || undefined,
                  values.formulaId,
                )}
                onChange={(value) => {
                  if (value === NEW_FORMULA) {
                    setFormulaOpen(true)
                    return
                  }
                  const { formula, fieldName, formulaId } =
                    parseFormulaChoice(value)
                  if (fieldName === NEW_FIELD) {
                    setFieldFor(formula)
                    return
                  }
                  setFormulaChosen(true)
                  setValues((current) => ({
                    ...current,
                    formula,
                    fieldName: fieldName || '',
                    formulaId,
                  }))
                }}
              />
              <p className="-mt-2 text-sm text-gray">
                {values.formula === 'CUSTOM'
                  ? `Consumo × (${formulas.find((item) => item.id === values.formulaId)?.expression || '…'})`
                  : formulaHelp(values.formula, values.fieldName || undefined)}
                {!onCreateField &&
                  !fields.length &&
                  values.formula !== 'CUSTOM' &&
                  ' Para calcular por um valor que o vendedor informa (nº de letras, distância entre ilhoses…), crie o campo em "Campos do orçamento" e ele passa a aparecer aqui.'}
              </p>
              {onCreateField && (
                <NewFieldPrompt
                  open={fieldFor !== null}
                  takenNames={fields.map((field) => field.name)}
                  onOpenChange={(next) => !next && setFieldFor(null)}
                  onSave={async (field) => {
                    if (!fieldFor || !(await onCreateField(field))) return false
                    setFormulaChosen(true)
                    setValues((current) => ({
                      ...current,
                      formula: fieldFor,
                      fieldName: field.name,
                      formulaId: undefined,
                    }))
                    return true
                  }}
                />
              )}
              {onCreateFormula && (
                <FormulaDialog
                  open={formulaOpen}
                  fields={fields}
                  lineRefs={lineRefs}
                  testVars={testVars}
                  onOpenChange={setFormulaOpen}
                  onSave={async (formulaValues) => {
                    const id = await onCreateFormula(formulaValues)
                    if (!id) return false
                    setFormulaChosen(true)
                    setValues((current) => ({
                      ...current,
                      formula: 'CUSTOM',
                      fieldName: '',
                      formulaId: id,
                    }))
                    return true
                  }}
                />
              )}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="new-line-per-unit">
                      {isTime
                        ? 'Tempo'
                        : `Consumo${unit && !hoursUnit ? ` (${unit === 'dia' ? 'por dia' : unit})` : ''}`}
                    </Label>
                    {timeField && (
                      <TimePrecisionPicker
                        value={values.timePrecision}
                        onChange={(value) => set('timePrecision', value)}
                      />
                    )}
                  </div>
                  {timeField ? (
                    <DurationInput
                      unit={hoursUnit ? 'h' : 'min'}
                      precision={values.timePrecision ?? 'hms'}
                      id="new-line-per-unit"
                      value={values.perUnit}
                      onChange={(minutes) => set('perUnit', minutes ?? 0)}
                    />
                  ) : (
                    <TypedNumberInput
                      id="new-line-per-unit"
                      value={values.perUnit}
                      onValueChange={(value) => set('perUnit', value)}
                    />
                  )}
                </div>
                {!isTime && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5">
                      <Label htmlFor="new-line-loss">Perda (%)</Label>
                      <InfoHint title="Perda">
                        <p>
                          Informe quanto do material se perde, em média, no
                          corte e nas sobras.
                        </p>
                        <p>Comece com um número aproximado e ajuste depois.</p>
                      </InfoHint>
                    </div>
                    <TypedNumberInput
                      id="new-line-loss"
                      value={values.lossPercent}
                      onValueChange={(value) => set('lossPercent', value)}
                    />
                  </div>
                )}
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5">
                    <Label htmlFor="new-line-minimum">
                      {isTime
                        ? 'Tempo mínimo'
                        : `Mínimo${unit && !hoursUnit ? ` (${unit})` : ''}`}
                    </Label>
                    <InfoHint title="Mínimo">
                      <p>
                        Informe o menor consumo ou tempo a considerar, para a
                        peça pequena não sair com valor irreal.
                      </p>
                      <p>Se não quiser mínimo, deixe vazio.</p>
                    </InfoHint>
                  </div>
                  {timeField ? (
                    <DurationInput
                      unit={hoursUnit ? 'h' : 'min'}
                      precision={values.timePrecision ?? 'hms'}
                      id="new-line-minimum"
                      placeholder="Sem mínimo"
                      value={values.minimum}
                      onChange={(minutes) => set('minimum', minutes)}
                    />
                  ) : (
                    <Input
                      id="new-line-minimum"
                      type="number"
                      min={0}
                      step="0.01"
                      placeholder="Sem mínimo"
                      value={values.minimum ?? ''}
                      onChange={(event) =>
                        set(
                          'minimum',
                          event.target.value === ''
                            ? null
                            : Number(event.target.value),
                        )
                      }
                    />
                  )}
                </div>
                {values.kind === 'LABOR' && (
                  <PeopleField
                    id="new-line-people"
                    value={values.people || 1}
                    onChange={(people) => set('people', people)}
                  />
                )}
              </div>
              {values.kind === 'LABOR' && (
                <div className="flex items-center gap-1.5 text-xs text-gray">
                  Como conta
                  <InfoHint title="Pessoas">
                    <p>
                      O número de pessoas multiplica o tempo: duas pessoas por
                      30 minutos são 60 minutos de mão de obra.
                    </p>
                  </InfoHint>
                </div>
              )}
            </>
          )}
          {!paperPick && (
            <OptionalFields
              optional={values.optional}
              optionalDefault={values.optionalDefault}
              onChange={(next) =>
                setValues((current) => ({ ...current, ...next }))
              }
            />
          )}
        </DialogBody>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={!valid}
            onClick={() =>
              onSave(
                paperPick
                  ? {
                      ...emptyLine('MATERIAL'),
                      name: 'Papel',
                      mode: 'CHOOSE',
                      formula: 'SHEET_YIELD',
                      optionIds: values.optionIds,
                    }
                  : { ...values, name: finalName },
              )
            }
          >
            {paperPick
              ? 'Adicionar papéis'
              : `Adicionar ${resourceKindObj[values.kind].toLowerCase()}`}
          </Button>
        </DialogFooter>
        {/* O cadastro do material abre por cima; salvo, ele volta escolhido */}
        <NewMaterialModal
          open={newMaterialOpen}
          onOpenChange={setNewMaterialOpen}
          defaultName={search.trim()}
          onCreated={(material) => setPendingId(`material:${material.id}`)}
        />
      </DialogContent>
    </Dialog>
  )
}

/* ---------------------------------------------------------------------------
 * Ajustar a linha só neste produto (IP-22, CP-8)
 * ------------------------------------------------------------------------- */

export type LineValues = {
  perUnit: number
  formula: FormulaKey
  lossPercent: number
  minimum: number | null
  optional: boolean
  optionalDefault: boolean
  // O campo do orçamento que a fórmula lê (IP-4)
  fieldName?: string
  fieldDefault?: number
  // A fórmula do produto, quando o tipo é 'CUSTOM' (IP-2)
  formulaId?: string
  // Pessoas na mão de obra (IP-13)
  people?: number
  // Aproveitamento de folha (AP-3, AP-4)
  sheetMargin?: number
  sheetGap?: number
  chargeWholeSheets?: boolean
  timePrecision?: TimePrecision
  // Consumo, perda e mínimo próprios de cada opção (IP-26)
  optionValues?: {
    id: string
    perUnit?: number
    lossPercent?: number
    minimum?: number | null
  }[]
}

const optionalNumber = (value: string) =>
  value === '' ? undefined : Number(value)

export function LineDialog({
  line,
  fields = [],
  formulas = [],
  lineRefs = [],
  testVars = {},
  onCreateFormula,
  onCreateField,
  variationName,
  ownStage,
  onOpenChange,
  onSave,
}: {
  line?: ComputedLine
  fields?: QuoteField[]
  formulas?: ProductFormula[]
  lineRefs?: string[]
  testVars?: { [name: string]: number }
  onCreateFormula?: (values: FormulaValues) => Promise<string | null>
  onCreateField?: (values: NewFieldValues) => Promise<boolean>
  // Na variação só o consumo muda: o 4x4 passa a folha duas vezes (PV-7)
  variationName?: string
  // A etapa foi montada no produto: não há processo por trás
  ownStage?: boolean
  onOpenChange: (open: boolean) => void
  onSave: (values: LineValues) => void
}) {
  const [values, setValues] = useState<LineValues>({
    perUnit: 0,
    formula: 'FIXED',
    lossPercent: 0,
    minimum: null,
    optional: false,
    optionalDefault: true,
  })
  const [formulaOpen, setFormulaOpen] = useState(false)
  // O cálculo escolhido em "Outro cálculo", à espera do campo novo
  const [fieldFor, setFieldFor] = useState<FormulaKey | null>(null)

  useEffect(() => {
    if (line) {
      setValues({
        perUnit: line.perUnit,
        formula: line.formula,
        lossPercent: line.lossPercent,
        minimum: line.minimum,
        optional: !!line.optional,
        optionalDefault: line.optionalDefault ?? true,
        fieldName: line.fieldName || '',
        fieldDefault: line.extraValue ?? 0,
        formulaId: line.formulaId,
        people: line.kind === 'LABOR' ? line.people || 1 : undefined,
        sheetMargin: line.sheetMargin,
        sheetGap: line.sheetGap,
        chargeWholeSheets: line.chargeWholeSheets,
        timePrecision: line.timePrecision,
        optionValues:
          line.mode === 'CHOOSE'
            ? line.options.map((option) => ({
                id: option.id,
                perUnit: option.perUnit,
                lossPercent: option.lossPercent,
                minimum: option.minimum,
              }))
            : undefined,
      })
    }
  }, [line])

  const unit = line?.selected?.unit || line?.options[0]?.unit || ''
  // Mão de obra é tempo: h:mm com o relógio, sem perda (03/10/2026)
  const isTime = line?.kind === 'LABOR' || unit === 'min'
  // A máquina por hora também é tempo, em hh:mm, mas com perda (20/11/2026)
  const hoursUnit = !isTime && unit === 'h'
  const timeField = isTime || hoursUnit

  return (
    <Dialog open={!!line} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <div className="flex items-center gap-4">
            <div>
              <DialogTitle>Ajustar {line?.name.toLowerCase()}</DialogTitle>
              <DialogDescription>
                {variationName
                  ? `Vale só na variação ${variationName}. O resto acompanha a base.`
                  : ownStage
                    ? 'Linha desta etapa do produto.'
                    : 'Vale só neste produto. O processo continua como está.'}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <DialogBody className="space-y-4">
          {!variationName && (
            <SelectBasic
              name="line-formula"
              label="Tipo de cálculo"
              options={[
                ...formulaOptionsFor(fields, formulas),
                ...(onCreateField ? otherFormulaOptions() : []),
                ...(onCreateFormula
                  ? [{ value: NEW_FORMULA, label: 'Nova fórmula…', group: '' }]
                  : []),
              ]}
              value={formulaChoiceValue(
                values.formula,
                values.fieldName || undefined,
                values.formulaId,
              )}
              onChange={(value) => {
                if (value === NEW_FORMULA) {
                  setFormulaOpen(true)
                  return
                }
                const { formula, fieldName, formulaId } =
                  parseFormulaChoice(value)
                if (fieldName === NEW_FIELD) {
                  setFieldFor(formula)
                  return
                }
                setValues((current) => ({
                  ...current,
                  formula,
                  fieldName: fieldName || '',
                  formulaId,
                }))
              }}
            />
          )}
          {!variationName && (
            <p className="-mt-2 text-sm text-gray">
              {values.formula === 'CUSTOM'
                ? `Consumo × (${formulas.find((item) => item.id === values.formulaId)?.expression || '…'})`
                : formulaHelp(values.formula, values.fieldName || undefined)}
              {!onCreateField &&
                !fields.length &&
                values.formula !== 'CUSTOM' &&
                ' Para calcular por um valor que o vendedor informa, crie o campo em "Campos do orçamento" e ele passa a aparecer aqui.'}
            </p>
          )}
          {!variationName && onCreateField && (
            <NewFieldPrompt
              open={fieldFor !== null}
              takenNames={fields.map((field) => field.name)}
              onOpenChange={(next) => !next && setFieldFor(null)}
              onSave={async (field) => {
                if (!fieldFor || !(await onCreateField(field))) return false
                setValues((current) => ({
                  ...current,
                  formula: fieldFor,
                  fieldName: field.name,
                  formulaId: undefined,
                }))
                return true
              }}
            />
          )}
          {!variationName && onCreateFormula && (
            <FormulaDialog
              open={formulaOpen}
              fields={fields}
              lineRefs={lineRefs}
              testVars={testVars}
              onOpenChange={setFormulaOpen}
              onSave={async (formulaValues) => {
                const id = await onCreateFormula(formulaValues)
                if (!id) return false
                setValues((current) => ({
                  ...current,
                  formula: 'CUSTOM',
                  fieldName: '',
                  formulaId: id,
                }))
                return true
              }}
            />
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="line-per-unit">
                  {isTime
                    ? 'Tempo'
                    : hoursUnit
                      ? 'Consumo'
                      : `Consumo (${unit})`}
                </Label>
                {timeField && (
                  <TimePrecisionPicker
                    value={values.timePrecision}
                    onChange={(value) =>
                      setValues((current) => ({
                        ...current,
                        timePrecision: value,
                      }))
                    }
                  />
                )}
              </div>
              {timeField ? (
                <DurationInput
                  unit={hoursUnit ? 'h' : 'min'}
                  precision={values.timePrecision ?? 'hms'}
                  id="line-per-unit"
                  value={values.perUnit}
                  onChange={(minutes) =>
                    setValues((current) => ({
                      ...current,
                      perUnit: minutes ?? 0,
                    }))
                  }
                />
              ) : (
                <TypedNumberInput
                  id="line-per-unit"
                  value={values.perUnit}
                  onValueChange={(value) =>
                    setValues((current) => ({ ...current, perUnit: value }))
                  }
                />
              )}
            </div>
            {!variationName && (
              <>
                {!isTime && (
                  <div className="space-y-2">
                    <Label htmlFor="line-loss">Perda (%)</Label>
                    <TypedNumberInput
                      id="line-loss"
                      value={values.lossPercent}
                      onValueChange={(value) =>
                        setValues((current) => ({
                          ...current,
                          lossPercent: value,
                        }))
                      }
                    />
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="line-minimum">
                    {isTime
                      ? 'Tempo mínimo'
                      : hoursUnit
                        ? 'Mínimo'
                        : `Mínimo (${unit})`}
                  </Label>
                  {timeField ? (
                    <DurationInput
                      unit={hoursUnit ? 'h' : 'min'}
                      precision={values.timePrecision ?? 'hms'}
                      id="line-minimum"
                      placeholder="Sem mínimo"
                      value={values.minimum}
                      onChange={(minutes) =>
                        setValues((current) => ({
                          ...current,
                          minimum: minutes,
                        }))
                      }
                    />
                  ) : (
                    <Input
                      id="line-minimum"
                      type="number"
                      min={0}
                      step="0.01"
                      placeholder="Sem mínimo"
                      value={values.minimum ?? ''}
                      onChange={(event) =>
                        setValues((current) => ({
                          ...current,
                          minimum:
                            event.target.value === ''
                              ? null
                              : Number(event.target.value),
                        }))
                      }
                    />
                  )}
                </div>
              </>
            )}
            {line?.kind === 'LABOR' && (
              <PeopleField
                id="line-people"
                value={values.people || 1}
                onChange={(people) =>
                  setValues((current) => ({ ...current, people }))
                }
              />
            )}
          </div>
          <p className="text-sm text-gray">
            {isTime
              ? 'O tempo mínimo impede que a peça pequena saia com tempo irreal: o preparo que existe mesmo para uma unidade. Pessoas multiplicam o tempo.'
              : 'A perda é somada ao consumo (a sobra do corte). O mínimo impede que a peça pequena saia com custo irreal.'}
          </p>
          {!variationName &&
            line?.formula === 'SHEET_YIELD' &&
            line.options.some((option) => option.sheet) && (
              <div className="space-y-3 rounded-lg border border-gray-200 p-4">
                <p className="text-sm font-medium text-gray-800">
                  Aproveitamento da folha
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5">
                      <Label htmlFor="line-sheet-margin">
                        Margem da folha (mm)
                      </Label>
                      <InfoHint title="Margem da folha">
                        <p>
                          Informe a borda da folha que não é aproveitada, em
                          cada lado.
                        </p>
                      </InfoHint>
                    </div>
                    <Input
                      id="line-sheet-margin"
                      type="number"
                      min={0}
                      step="1"
                      placeholder="0"
                      value={values.sheetMargin ?? ''}
                      onChange={(event) =>
                        setValues((current) => ({
                          ...current,
                          sheetMargin: optionalNumber(event.target.value),
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5">
                      <Label htmlFor="line-sheet-gap">
                        Espaçamento entre peças (mm)
                      </Label>
                      <InfoHint title="Espaçamento entre peças">
                        <p>
                          Informe o vão deixado entre uma peça e outra na folha,
                          para o corte.
                        </p>
                      </InfoHint>
                    </div>
                    <Input
                      id="line-sheet-gap"
                      type="number"
                      min={0}
                      step="1"
                      placeholder="0"
                      value={values.sheetGap ?? ''}
                      onChange={(event) =>
                        setValues((current) => ({
                          ...current,
                          sheetGap: optionalNumber(event.target.value),
                        }))
                      }
                    />
                  </div>
                </div>
                <label className="flex items-start justify-between gap-6">
                  <span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-medium text-gray-800">
                        Cobrar a folha inteira
                      </span>
                      <InfoHint title="Cobrar a folha inteira">
                        <p>Ligado, cobra a folha ou chapa inteira.</p>
                        <p>
                          Desligado, cobra só a parte usada, quando a sobra
                          volta para o estoque. O padrão vem do cadastro do
                          material.
                        </p>
                      </InfoHint>
                    </div>
                  </span>
                  <Switch
                    checked={values.chargeWholeSheets !== false}
                    onCheckedChange={(checked) =>
                      setValues((current) => ({
                        ...current,
                        chargeWholeSheets: checked,
                      }))
                    }
                    aria-label="Cobrar a folha inteira"
                  />
                </label>
              </div>
            )}
          {!variationName && line?.mode === 'CHOOSE' && values.optionValues && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-800">
                Por opção
                <span className="font-normal text-gray">
                  {' '}
                  · em branco, vale o da linha
                </span>
              </p>
              <div className="overflow-x-auto rounded-lg border border-gray-200">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-left text-xs text-gray">
                    <tr>
                      <th className="px-3 py-2 font-medium">Opção</th>
                      <th className="px-3 py-2 font-medium">
                        {isTime ? 'Tempo' : 'Consumo'}
                      </th>
                      {!isTime && (
                        <th className="px-3 py-2 font-medium">Perda (%)</th>
                      )}
                      <th className="px-3 py-2 font-medium">
                        {isTime ? 'Tempo mínimo' : 'Mínimo'}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {line.options.map((option) => {
                      const current = values.optionValues?.find(
                        (item) => item.id === option.id,
                      )
                      const setOption = (
                        key: 'perUnit' | 'lossPercent' | 'minimum',
                        value: number | undefined,
                      ) =>
                        setValues((state) => ({
                          ...state,
                          optionValues: state.optionValues?.map((item) =>
                            item.id === option.id
                              ? { ...item, [key]: value }
                              : item,
                          ),
                        }))

                      return (
                        <tr
                          key={option.id}
                          className="border-t border-gray-100"
                        >
                          <td className="px-3 py-2 text-gray-800">
                            {option.name}
                          </td>
                          <td className="px-3 py-2">
                            {timeField ? (
                              <DurationInput
                                unit={hoursUnit ? 'h' : 'min'}
                                precision={values.timePrecision ?? 'hms'}
                                aria-label={`Tempo de ${option.name}`}
                                placeholder={formatDuration(
                                  hoursUnit
                                    ? values.perUnit * 60
                                    : values.perUnit,
                                )}
                                value={current?.perUnit ?? null}
                                onChange={(minutes) =>
                                  setOption('perUnit', minutes ?? undefined)
                                }
                              />
                            ) : (
                              <Input
                                type="number"
                                min={0}
                                step="0.01"
                                aria-label={`Consumo de ${option.name}`}
                                placeholder={String(values.perUnit)}
                                value={current?.perUnit ?? ''}
                                onChange={(event) =>
                                  setOption(
                                    'perUnit',
                                    optionalNumber(event.target.value),
                                  )
                                }
                              />
                            )}
                          </td>
                          {!isTime && (
                            <td className="px-3 py-2">
                              <Input
                                type="number"
                                min={0}
                                step="1"
                                aria-label={`Perda de ${option.name}`}
                                placeholder={String(values.lossPercent)}
                                value={current?.lossPercent ?? ''}
                                onChange={(event) =>
                                  setOption(
                                    'lossPercent',
                                    optionalNumber(event.target.value),
                                  )
                                }
                              />
                            </td>
                          )}
                          <td className="px-3 py-2">
                            {timeField ? (
                              <DurationInput
                                unit={hoursUnit ? 'h' : 'min'}
                                precision={values.timePrecision ?? 'hms'}
                                aria-label={`Tempo mínimo de ${option.name}`}
                                placeholder={
                                  values.minimum === null
                                    ? '-'
                                    : formatDuration(
                                        hoursUnit
                                          ? values.minimum * 60
                                          : values.minimum,
                                      )
                                }
                                value={current?.minimum ?? null}
                                onChange={(minutes) =>
                                  setOption('minimum', minutes ?? undefined)
                                }
                              />
                            ) : (
                              <Input
                                type="number"
                                min={0}
                                step="0.01"
                                aria-label={`Mínimo de ${option.name}`}
                                placeholder={
                                  values.minimum === null
                                    ? '-'
                                    : String(values.minimum)
                                }
                                value={current?.minimum ?? ''}
                                onChange={(event) =>
                                  setOption(
                                    'minimum',
                                    optionalNumber(event.target.value),
                                  )
                                }
                              />
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-gray">
                Sobre o consumo
                <InfoHint title="Consumo por opção">
                  <p>
                    No mesmo grupo de opções, cada material pode ter o seu
                    consumo, perda e mínimo. Exemplo: o ACM usa 1,0 e o PVC 1,2,
                    com mínimo de 0,5.
                  </p>
                  <p>Em branco, vale o da linha.</p>
                </InfoHint>
              </div>
            </div>
          )}
          {!variationName && (
            <OptionalFields
              optional={values.optional}
              optionalDefault={values.optionalDefault}
              onChange={(next) =>
                setValues((current) => ({ ...current, ...next }))
              }
            />
          )}
        </DialogBody>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button type="button" onClick={() => onSave(values)}>
            Salvar ajuste
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/* ---------------------------------------------------------------------------
 * Regras de venda do processo dentro do produto (IP-18, MS-3 a MS-6)
 * ------------------------------------------------------------------------- */

const describe = (rules: SaleRules) =>
  [
    quantityModeObj[rules.quantityMode],
    rules.followsBase ? 'acompanha a quantidade da base' : 'uma vez por pedido',
    dimensionRuleOptions.find((item) => item.value === rules.dimension)?.label,
    rules.timeField
      ? `com campo tempo (${formatDuration(rules.timeFieldDefault || 0)})`
      : null,
  ]
    .filter(Boolean)
    .join(' · ')

export function RulesDialog({
  block,
  onOpenChange,
  onSave,
}: {
  block?: ComputedBlock
  onOpenChange: (open: boolean) => void
  onSave: (rules: SaleRules | null, name: string, taskType: string) => void
}) {
  const [useLocal, setUseLocal] = useState(false)
  const [rules, setRules] = useState<SaleRules | null>(null)
  const [name, setName] = useState('')
  const [taskType, setTaskType] = useState('')
  // Os tipos de tarefa cadastrados, no lugar da lista fixa (item 22)
  const taskTypes = useTaskTypeOptions(taskType)

  // Na etapa montada no produto, as regras são dela: não há o que sobrescrever
  const own = block?.processId === null

  useEffect(() => {
    if (block) {
      setUseLocal(block.processId === null || !!block.localRules)
      setRules(block.localRules ?? block.originalRules)
      setName(block.name)
      setTaskType(block.taskType)
    }
  }, [block])

  if (!block || !rules) return null

  const set = <K extends keyof SaleRules>(key: K, value: SaleRules[K]) =>
    setRules((current) => (current ? { ...current, [key]: value } : current))

  return (
    <Dialog open={!!block} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[855px]">
        <DialogHeader>
          <div className="flex items-center gap-4">
            <div>
              <DialogTitle>Configurar · {block.name}</DialogTitle>
              <DialogDescription>
                Como esta etapa aparece para o vendedor no orçamento.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <DialogBody className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="rules-block-name">
              {own ? 'Nome da etapa' : 'Nome neste produto'}
            </Label>
            <Input
              id="rules-block-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            {!own && (
              <div className="flex items-center gap-1.5 text-xs text-gray">
                Onde muda
                <InfoHint title="Nome da etapa">
                  <p>
                    O nome muda só neste produto. O processo continua com o nome
                    dele.
                  </p>
                </InfoHint>
              </div>
            )}
          </div>

          <SelectBasic
            name="rules-task-type"
            label="Tipo de tarefa na produção"
            labelSuffix={
              <InfoHint title="Tipo de tarefa na produção">
                <p>Escolha o tipo de tarefa que esta etapa gera na produção.</p>
                <p>Os tipos são cadastrados em Configurações › Produção.</p>
              </InfoHint>
            }
            options={taskTypes.options.map((item) => ({
              value: item,
              label: item,
            }))}
            value={taskType}
            onChange={(value) => value && setTaskType(String(value))}
          />
          {taskTypes.missing(taskType) && (
            <p className="text-sm text-warning-700">
              Não há tipo de tarefa &quot;{taskType}&quot; em Configurações ›
              Produção: a tarefa vai para o tipo padrão, Produção.
            </p>
          )}

          {!own && (
            <>
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm">
                <p className="font-medium text-gray-800">Regras do processo</p>
                <p className="mt-1 text-gray">
                  {describe(block.originalRules)}
                </p>
                <p className="mt-2 text-gray">
                  Mudar o processo muda todos os produtos que o usam — isso se
                  faz em{' '}
                  <Link
                    href="/configuracoes/produtos/processos"
                    className="font-medium text-brand-700 hover:underline"
                  >
                    Processos
                  </Link>
                  , não daqui.
                </p>
              </div>

              <label className="flex items-start justify-between gap-6">
                <span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-medium text-gray-800">
                      Usar regras próprias neste produto
                    </span>
                    <InfoHint title="Regras próprias">
                      <p>
                        Ligado, as regras valem só nesta etapa deste produto.
                      </p>
                      <p>Desligado, a etapa segue as regras do processo.</p>
                    </InfoHint>
                  </div>
                </span>
                <Switch
                  checked={useLocal}
                  onCheckedChange={setUseLocal}
                  aria-label="Usar regras próprias neste produto"
                />
              </label>
            </>
          )}

          <fieldset
            disabled={!useLocal}
            className={cn(
              'grid grid-cols-1 gap-4 sm:grid-cols-2',
              !useLocal && 'pointer-events-none opacity-50',
            )}
          >
            <SelectBasic
              name="rules-quantity"
              label="Quantidade"
              labelSuffix={
                <InfoHint title="Quantidade">
                  <p>
                    Escolha de onde vem a quantidade desta etapa no orçamento:
                    sempre uma, a que o vendedor digitar ou quantas cabem na
                    base.
                  </p>
                </InfoHint>
              }
              options={toOptions(quantityModeObj)}
              value={rules.quantityMode}
              onChange={(value) => set('quantityMode', value as QuantityMode)}
            />
            <SelectBasic
              name="rules-follows"
              label="Em relação à base"
              labelSuffix={
                <InfoHint title="Em relação à base">
                  <p>
                    <strong>Acompanha a quantidade da base:</strong> 10 unidades
                    do produto pedem 10 vezes esta etapa.
                  </p>
                  <p>
                    <strong>Uma vez por pedido:</strong> a etapa entra uma vez
                    só, qualquer que seja a quantidade, como uma taxa de arte.
                  </p>
                </InfoHint>
              }
              options={[
                { value: 'yes', label: 'Acompanha a quantidade da base' },
                { value: 'no', label: 'Uma vez por pedido' },
              ]}
              value={rules.followsBase ? 'yes' : 'no'}
              onChange={(value) => set('followsBase', value === 'yes')}
            />
            <SelectBasic
              name="rules-dimension"
              label="Medida"
              labelSuffix={
                <InfoHint title="Medida">
                  <p>
                    Escolha qual medida o orçamento usa nesta etapa: nenhuma, a
                    que o vendedor digitar, uma medida fixa ou a mesma da base.
                  </p>
                </InfoHint>
              }
              options={dimensionRuleOptions}
              value={rules.dimension}
              onChange={(value) => set('dimension', value as DimensionRule)}
            />
            {/* O campo extra da etapa saiu (03/10/2026): a linha aponta para
                um campo do orçamento do produto (IP-4) */}
            <label className="flex items-center justify-between gap-4 rounded-lg border border-gray-200 px-4 py-3">
              <span className="flex items-center gap-1.5 text-sm font-medium">
                Campo tempo
                <InfoHint title="Campo tempo">
                  <p>
                    Ligado, o orçamento pede ao vendedor o tempo desta etapa,
                    como as horas de uma instalação.
                  </p>
                </InfoHint>
              </span>
              <Switch
                checked={rules.timeField}
                onCheckedChange={(checked) => set('timeField', checked)}
                aria-label="Campo tempo"
              />
            </label>
            {rules.timeField && (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5">
                  <Label htmlFor="rules-time-default">
                    Tempo padrão (hh:mm)
                  </Label>
                  <InfoHint title="Tempo padrão">
                    <p>
                      O tempo que já vem preenchido no orçamento. O vendedor
                      pode trocar.
                    </p>
                  </InfoHint>
                </div>
                <DurationInput
                  id="rules-time-default"
                  value={rules.timeFieldDefault || 0}
                  onChange={(minutes) => set('timeFieldDefault', minutes ?? 0)}
                />
              </div>
            )}
            <label className="flex items-center justify-between gap-4 rounded-lg border border-gray-200 px-4 py-3">
              <span className="text-sm font-medium">
                Vendedor pode renomear
              </span>
              <Switch
                checked={rules.descriptionEditable}
                onCheckedChange={(checked) =>
                  set('descriptionEditable', checked)
                }
                aria-label="Vendedor pode renomear"
              />
            </label>
          </fieldset>
        </DialogBody>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={!name.trim()}
            onClick={() => onSave(useLocal ? rules : null, name, taskType)}
          >
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/* ---------------------------------------------------------------------------
 * Opções da linha: acrescentar e remover recursos de uma escolha ou lista.
 * O mesmo recurso pode entrar mais de uma vez, com um nome de configuração
 * para cada — "Refile lona", "Refile PVC", "Refile ACM" (IP-27)
 * ------------------------------------------------------------------------- */

export function OptionsDialog({
  line,
  resources,
  onOpenChange,
  onAdd,
  onRemove,
}: {
  line?: ComputedLine
  resources: AssemblyResource[]
  onOpenChange: (open: boolean) => void
  onAdd: (values: {
    resourceId: string
    configName: string
    perUnit?: number
  }) => Promise<boolean>
  onRemove: (optionId: string) => void
}) {
  const [resourceId, setResourceId] = useState('')
  const [configName, setConfigName] = useState('')
  const [perUnit, setPerUnit] = useState('')

  useEffect(() => {
    setResourceId('')
    setConfigName('')
    setPerUnit('')
  }, [line?.id])

  if (!line) return null

  const unit = line.options[0]?.unit
  // Mesma unidade na escolha: é o que permite trocar uma pela outra (IP-39)
  const available = resources.filter(
    (item) =>
      item.kind === line.kind &&
      !item.variationCount &&
      (line.mode !== 'CHOOSE' || !unit || item.unit === unit),
  )
  const repeated = line.options.some(
    (option) => (option.resourceId || option.id) === resourceId,
  )

  return (
    <Dialog open={!!line} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[640px]">
        <DialogHeader>
          <div className="flex items-center gap-4">
            <div>
              <DialogTitle>Opções · {line.name}</DialogTitle>
              <DialogDescription>
                {line.mode === 'CHOOSE'
                  ? 'Entre estas, entra no custo só a escolhida.'
                  : 'O vendedor informa no orçamento quanto usou de cada uma.'}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <DialogBody className="space-y-5">
          <div className="divide-y divide-gray-100 rounded-lg border border-gray-200">
            {line.options.map((option) => (
              <div
                key={option.id}
                className="flex items-center justify-between gap-3 px-4 py-2"
              >
                <span className="text-sm text-gray-800">
                  {option.name}
                  {option.id === line.selectedId && line.mode === 'CHOOSE' && (
                    <span className="text-gray"> · escolhida</span>
                  )}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="errorGhost"
                  disabled={line.options.length <= 1}
                  LeftIcon={IconTrash}
                  aria-label={`Remover ${option.name}`}
                  onClick={() => onRemove(option.id)}
                >
                  Remover
                </Button>
              </div>
            ))}
          </div>

          <form
            className="space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-4"
            onSubmit={async (event) => {
              event.preventDefault()
              const added = await onAdd({
                resourceId,
                configName,
                perUnit: perUnit === '' ? undefined : Number(perUnit),
              })
              if (added) {
                setResourceId('')
                setConfigName('')
                setPerUnit('')
              }
            }}
          >
            <p className="text-sm font-medium text-gray-800">
              Acrescentar opção
            </p>
            <SelectBasic
              name="option-resource"
              label="Recurso"
              placeholder="Escolha o recurso"
              options={available.map((item) => ({
                value: item.id,
                label: `${item.name} (${item.unit})`,
              }))}
              value={resourceId}
              onChange={(value) => setResourceId(String(value))}
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="option-config-name" requiredMark={repeated}>
                  Nome da configuração
                </Label>
                <Input
                  id="option-config-name"
                  placeholder="Ex.: Refile PVC"
                  value={configName}
                  onChange={(event) => setConfigName(event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="option-per-unit">
                  Consumo{unit ? ` (${unit})` : ''}
                </Label>
                <Input
                  id="option-per-unit"
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder={`${line.perUnit} (o da linha)`}
                  value={perUnit}
                  onChange={(event) => setPerUnit(event.target.value)}
                />
              </div>
            </div>
            <p className="text-sm text-gray">
              {repeated
                ? 'Este recurso já está na linha: o nome diferencia as configurações.'
                : 'Com nome, o mesmo recurso pode entrar de novo com outro consumo.'}
            </p>
            <Button
              type="submit"
              variant="neutralOutline"
              LeftIcon={IconPlus}
              disabled={!resourceId || (repeated && !configName.trim())}
            >
              Acrescentar
            </Button>
          </form>
        </DialogBody>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/* ---------------------------------------------------------------------------
 * Parte: outro produto com composição usado como etapa (IP-9)
 * ------------------------------------------------------------------------- */

export function PartDialog({
  open,
  candidates,
  onOpenChange,
  onPick,
}: {
  open: boolean
  candidates: {
    productId: string
    name: string
    code: string
    status: string
    stages: number
  }[]
  onOpenChange: (open: boolean) => void
  onPick: (productId: string) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <div className="flex items-center gap-4">
            <div>
              <DialogTitle>Acrescentar parte</DialogTitle>
              <DialogDescription>
                Outro produto com composição, usado dentro deste — o quadro de
                ferro da placa, a letra caixa da fachada.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <DialogBody className="space-y-2">
          {candidates.length ? (
            candidates.map((item) => (
              <button
                key={item.productId}
                type="button"
                onClick={() => onPick(item.productId)}
                className="flex w-full items-center justify-between gap-3 rounded-lg border border-gray-200 px-4 py-3 text-left hover:border-brand-300 hover:bg-brand-25"
              >
                <span>
                  <span className="block font-medium text-gray-800">
                    {item.name}
                  </span>
                  <span className="block text-sm text-gray">
                    {[
                      item.code,
                      `${item.stages} ${item.stages === 1 ? 'etapa' : 'etapas'}`,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </span>
                {item.status === 'PART' && (
                  <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                    Parte
                  </span>
                )}
              </button>
            ))
          ) : (
            <p className="text-sm text-gray">
              Nenhum outro produto com composição. Monte a composição da parte
              no produto dela, com a situação &quot;Parte&quot;.
            </p>
          )}
        </DialogBody>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
