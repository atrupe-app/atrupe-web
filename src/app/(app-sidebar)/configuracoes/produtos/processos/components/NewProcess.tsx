'use client'

// O diálogo do processo, no mesmo desenho do diálogo do produto: abas
// Processo · Composição · Uso, cabeçalho, rodapé e reabertura depois de criar.
// Em edição, o Salvar do rodapé grava o card Processo (PAD-5, 05/10/2026) e
// o Inativar abre o "onde é usado" (PAD-7), como no produto e no material.
// Processo e produto são a mesma coisa vista de dois lugares — o trabalho de
// um setor com máquina, material e mão de obra — e por isso se cadastram do
// mesmo jeito (design.md §17: funções semelhantes, telas iguais).

// React
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'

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
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Label, RequiredMark } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { FeaturedIcon } from '@/components/ui/featured-icon'

// Components
import { SelectBasic } from '@/components/common/form/FormSelect'
import { afterBaseObj } from '@/consts/processes'
import type { AfterBase } from '@/app/(app-sidebar)/configuracoes/produtos/[id]/composicao/assembly'
import { PermissionGate } from '@/components/common/PermissionGate'
import {
  ProcessEditor,
  type ProcessSaveHandle,
} from '../[id]/components/ProcessEditor'
import { InactivateProcessDialog } from './InactivateProcessDialog'

// Actions
import { createProcessDef, getProcessDetail } from '@/actions/processes'

// Hooks / Store
import { useCompanySectors } from '@/hooks/queries/useCompanySectors'

// Third-party
import { toast } from 'sonner'
import { useQuery, useQueryClient } from '@tanstack/react-query'

// Icons
import {
  IconPencil,
  IconListCheck,
  IconPlus,
  IconLink,
  IconCircle,
  IconHierarchy2,
  IconCircleCheck,
  IconRulerMeasure,
  IconCalculator,
  IconRoute,
  IconCircleCheckFilled,
} from '@tabler/icons-react'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { ICON_SIZE } from '@/components/ui/icon'

// O básico da venda do processo
import { typeBrl } from '@/components/common/BrlInput'
import {
  PERIMETER,
  UNITS,
  chargeValues,
  toCents,
  unitShort,
} from '../../components/ComplementFormDialog'
import { createProcessSale } from '@/actions/product-complements'

// Utils
import { cn } from '@/lib/utils'

export type ProcessTab = 'general' | 'composition' | 'steps'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  editMode?: boolean
  processId?: string
  // Depois de criar, o processo reabre na Composição (como o produto, CP-16)
  initialTab?: ProcessTab
  onCreated?: (processId: string) => void
}

const EDIT = ['product_settings:composition:edit']

// As duas preferências como cartões de regra, no desenho do modal de
// precificação (openspec/design.md): o texto de apoio diz quando usar cada
// uma, com "acabamento" e "serviço principal" como exemplos (05/10/2026)
const afterBaseCards: { value: AfterBase; Icon: typeof IconLink }[] = [
  { value: 'OWN', Icon: IconRulerMeasure },
  { value: 'INHERIT', Icon: IconLink },
]

// Os produtos que usam o processo, como consulta (28/10/2026)
function UsedInLine({
  usedIn,
}: {
  usedIn: { productId: string; name: string; offered?: boolean }[]
}) {
  if (!usedIn.length)
    return (
      <span className="text-sm text-gray">Ainda não é usado em produtos.</span>
    )
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="text-sm text-gray underline-offset-2 hover:text-brand-700 hover:underline"
        >
          {usedIn.length === 1
            ? 'Usado em 1 produto · ver lista'
            : `Usado em ${usedIn.length} produtos · ver lista`}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[320px] space-y-2" align="start">
        <p className="text-xs text-gray">
          Os produtos acompanham este processo: mudar a montagem muda todos
          eles. O que cada produto ajustou só para ele continua como está, e os
          orçamentos já feitos não mudam.
        </p>
        <ul className="max-h-[240px] space-y-1 overflow-y-auto">
          {usedIn.map((item) => (
            <li key={item.productId}>
              {/* O produto que só oferece o processo no pedido não tem a
                  etapa dele: sem atalho para a composição */}
              {item.offered ? (
                <span className="block px-2 py-1.5 text-sm text-gray-800">
                  {item.name}
                  <span className="text-gray"> · oferecido no pedido</span>
                </span>
              ) : (
                <Link
                  href={`/configuracoes/produtos/${item.productId}/composicao`}
                  className="block rounded-md px-2 py-1.5 text-sm text-gray-800 hover:bg-gray-50"
                >
                  {item.name}
                </Link>
              )}
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  )
}

// O que só existe depois de salvar, como na aba Composição do produto novo
function AfterSave({ title, text }: { title: string; text: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <FeaturedIcon tone="brand" Icon={IconHierarchy2} />
      <p className="text-base font-semibold text-gray-700">{title}</p>
      <p className="max-w-md text-sm text-gray">{text}</p>
    </div>
  )
}

export function ProcessDialog({
  open,
  onOpenChange,
  editMode = false,
  processId,
  initialTab = 'general',
  onCreated,
}: Props) {
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<ProcessTab>(initialTab)
  const [name, setName] = useState('')
  const [sector, setSector] = useState('')
  const [afterBase, setAfterBase] = useState<AfterBase>('INHERIT')
  // O básico de todo processo: nome, preço e forma de cobrar (30/12/2026)
  const [unitKind, setUnitKind] = useState('UNITY')
  const [price, setPrice] = useState('')
  const [saving, setSaving] = useState(false)
  // O que o card Processo tem pendente e como gravar (PAD-5)
  const [saveHandle, setSaveHandle] = useState<ProcessSaveHandle | null>(null)
  const [inactivateOpen, setInactivateOpen] = useState(false)
  const [simulationOpen, setSimulationOpen] = useState(false)

  // Os setores da empresa, do cadastro de setores (05/10/2026). Enquanto a
  // lista carrega, o campo diz isso em vez de parecer travado; se falhou,
  // dá para tentar de novo sem fechar o diálogo
  const {
    sectors: sectorNames,
    defaultSector,
    isLoading: sectorsLoading,
    isError: resourcesError,
  } = useCompanySectors()
  const sectors = useMemo(() => sectorNames, [sectorNames])
  const ready = editMode && !!processId
  const refetchResources = () =>
    queryClient.invalidateQueries({ queryKey: ['sectors'] })

  // Em edição, o título e a situação vêm do processo; as seções são do editor
  const { data: detailRes } = useQuery({
    queryKey: ['process-detail', processId, undefined],
    queryFn: () => getProcessDetail({ processId: processId || '' }),
    enabled: open && editMode && !!processId,
  })
  const detail = detailRes?.data

  useEffect(() => {
    if (!open) return
    setActiveTab(initialTab)
    setName('')
    setSector(defaultSector)
    setAfterBase('INHERIT')
    setUnitKind('UNITY')
    setPrice('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialTab])

  useEffect(() => {
    if (open && !sector && defaultSector) setSector(defaultSector)
  }, [open, sector, defaultSector])

  const priceCents = toCents(price)

  const save = async () => {
    setSaving(true)
    const res = await createProcessDef({
      name,
      sector,
      afterBase,
    })
    if (!res.success || !res.data) {
      setSaving(false)
      return toast.error(res.message)
    }
    // O preço e a forma de cobrar ficam no cadastro de venda do processo
    // A origem das medidas é a escolhida acima: o perímetro não a muda
    const charge = chargeValues(unitKind, priceCents ?? 0, false)
    const sale = await createProcessSale({
      processId: res.data,
      name: name.trim(),
      sector,
      unitKind: charge.unitKind,
      rawUnitCost: charge.rawUnitCost,
      followsItem: afterBase === 'INHERIT',
      lengthBy: charge.lengthBy,
    })
    setSaving(false)
    if (!sale.success) {
      toast.error(
        `O processo foi criado, mas o preço não foi gravado: ${sale.message || 'tente de novo na página do processo'}`,
      )
    } else {
      toast.success('Processo criado')
    }
    await queryClient.invalidateQueries({ queryKey: ['process-list'] })
    onOpenChange(false)
    onCreated?.(res.data)
  }

  // Em edição, o Salvar do rodapé grava o card Processo e fecha, como o
  // produto (PAD-5). Sem nada pendente, só fecha
  const saveEdit = async () => {
    setSaving(true)
    const done = saveHandle ? await saveHandle.save() : true
    setSaving(false)
    if (done) onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          activeTab === 'general' ? 'sm:max-w-[855px]' : 'sm:max-w-[1180px]',
        )}
      >
        <DialogHeader>
          <DialogTitle>
            <div className="flex items-center gap-4">
              <span>
                {editMode
                  ? `Editar processo${detail ? ` · ${detail.block.name}` : ''}`
                  : 'Novo processo'}
              </span>
            </div>
          </DialogTitle>
          {/* "Usado em" é consulta, não montagem: uma linha no cabeçalho,
              com a lista ao clicar (28/10/2026) */}
          {ready && detail ? (
            <DialogDescription asChild>
              <div>
                <UsedInLine usedIn={detail.usedIn} />
              </div>
            </DialogDescription>
          ) : (
            <DialogDescription hidden></DialogDescription>
          )}
        </DialogHeader>
        <DialogBody className="p-0">
          <Tabs
            value={activeTab}
            onValueChange={(value) => setActiveTab(value as ProcessTab)}
            className="flex flex-col h-full"
          >
            <div className="flex items-center justify-between gap-4 px-6 pt-4 border-b border-gray-100">
              <TabsList>
                <TabsTrigger value="general">
                  <IconListCheck
                    aria-hidden
                    size={ICON_SIZE.sm}
                    className="mr-1.5"
                  />
                  Processo
                </TabsTrigger>
                <TabsTrigger value="composition">
                  <IconHierarchy2
                    aria-hidden
                    size={ICON_SIZE.sm}
                    className="mr-1.5"
                  />
                  Composição
                </TabsTrigger>
                <TabsTrigger value="steps">
                  <IconRoute
                    aria-hidden
                    size={ICON_SIZE.sm}
                    className="mr-1.5"
                  />
                  Etapas
                </TabsTrigger>
              </TabsList>
              {/* A Simulação fica separada da composição (28/10/2026) */}
              {ready && activeTab === 'composition' && (
                <Button
                  type="button"
                  size="sm"
                  variant="neutralOutline"
                  LeftIcon={IconCalculator}
                  onClick={() => setSimulationOpen(true)}
                >
                  Simular
                </Button>
              )}
            </div>

            <ScrollArea className="flex-1 max-h-[calc(100vh-280px)]">
              {/* Em edição a aba fica montada mesmo inativa: o que foi
                  digitado no card Processo sobrevive à troca de aba até o
                  Salvar do rodapé (PAD-5) */}
              <TabsContent
                value="general"
                className="mt-0 p-6 data-[state=inactive]:hidden"
                forceMount={ready || undefined}
              >
                {ready ? (
                  <ProcessEditor
                    id={processId!}
                    embedded
                    section="config"
                    onSaveHandle={setSaveHandle}
                  />
                ) : (
                  // Os três campos de abertura, na ordem em que fazem
                  // sentido (MS-1). O resto se monta depois de salvar
                  <div className="flex flex-wrap gap-4">
                    <div className="flex flex-[1_0_100%] flex-col sm:flex-[1_0_400px]">
                      <Label htmlFor="process-name" className="mb-2">
                        Nome do processo
                        <RequiredMark />
                      </Label>
                      <Input
                        id="process-name"
                        autoFocus
                        placeholder="Ex.: Impressão solvente, Bainha, Ilhós"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                      />
                    </div>
                    <SelectBasic
                      name="process-sector"
                      label="Setor"
                      placeholder={
                        sectorsLoading ? 'Carregando setores…' : 'Setor'
                      }
                      emptyMessage={
                        sectorsLoading
                          ? 'Carregando setores…'
                          : 'Nenhum setor disponível'
                      }
                      className="flex-[1_0_190px]"
                      options={sectors.map((item) => ({
                        value: item,
                        label: item,
                      }))}
                      value={sector}
                      onChange={(value) => value && setSector(String(value))}
                    />
                    <SelectBasic
                      name="process-new-unit"
                      label="Como cobra"
                      className="flex-[1_0_190px]"
                      options={UNITS.map(({ value, label }) => ({
                        value,
                        label,
                      }))}
                      value={unitKind}
                      onChange={(value) => value && setUnitKind(String(value))}
                    />
                    <div className="flex flex-[1_0_190px] flex-col">
                      <Label htmlFor="process-new-price" className="mb-2">
                        {`Preço por ${unitShort(unitKind)}`}
                        <RequiredMark />
                      </Label>
                      <Input
                        id="process-new-price"
                        inputMode="numeric"
                        placeholder="0,00"
                        startAdornment={<span className="text-sm">R$</span>}
                        value={price}
                        onChange={(event) =>
                          setPrice(typeBrl(event.target.value))
                        }
                      />
                    </div>
                    <div className="flex w-full flex-col">
                      <Label className="mb-2">Origem das medidas</Label>
                      <div
                        role="radiogroup"
                        aria-label="Origem das medidas"
                        className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                      >
                        {afterBaseCards.map(({ value, Icon }) => {
                          const selected = afterBase === value
                          return (
                            <button
                              key={value}
                              type="button"
                              role="radio"
                              aria-checked={selected}
                              onClick={() => setAfterBase(value)}
                              className={cn(
                                'flex items-start gap-3 rounded-lg border bg-white p-3 text-left transition-colors',
                                selected
                                  ? 'border-brand bg-success-25'
                                  : 'border-gray-200 hover:border-gray-300',
                              )}
                            >
                              <FeaturedIcon
                                tone={selected ? 'brand' : 'neutral'}
                                size="sm"
                                Icon={Icon}
                              />
                              <span className="flex-1">
                                <span className="block text-sm font-medium text-gray-900">
                                  {afterBaseObj[value].label}
                                </span>
                                <span className="block text-sm text-gray">
                                  {afterBaseObj[value].help}
                                </span>
                              </span>
                              {selected ? (
                                <IconCircleCheckFilled
                                  size={ICON_SIZE.md}
                                  className="shrink-0 text-brand-600"
                                  aria-hidden="true"
                                />
                              ) : (
                                <IconCircle
                                  size={ICON_SIZE.md}
                                  className="shrink-0 text-gray-300"
                                  aria-hidden="true"
                                />
                              )}
                            </button>
                          )
                        })}
                      </div>
                      {unitKind === PERIMETER && (
                        <p
                          className={
                            afterBase === 'INHERIT'
                              ? 'mt-2 text-sm text-gray'
                              : 'mt-2 text-sm text-warning-700'
                          }
                        >
                          {afterBase === 'INHERIT'
                            ? 'O perímetro é o contorno do item: os quatro lados da medida vendida.'
                            : 'O perímetro só vale com a medida do item. Com a medida informada na venda, o vendedor digita os metros.'}
                        </p>
                      )}
                    </div>
                    {resourcesError && (
                      <p className="w-full text-sm text-error-700">
                        Não foi possível carregar os setores.{' '}
                        <button
                          type="button"
                          className="underline"
                          onClick={() => refetchResources()}
                        >
                          Tentar de novo
                        </button>
                      </p>
                    )}
                    <p className="w-full text-sm text-gray">
                      Depois de salvar, monte os recursos na aba Composição e as
                      etapas de antes e depois na aba Etapas.
                    </p>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="composition" className="mt-0 p-6">
                {ready ? (
                  <ProcessEditor
                    id={processId!}
                    embedded
                    section="resources"
                    simulationOpen={simulationOpen}
                    onSimulationOpenChange={setSimulationOpen}
                  />
                ) : (
                  <AfterSave
                    title="Os recursos e o tempo vêm depois de salvar"
                    text="Preencha a aba Processo e salve. O processo reabre nesta aba para você montar as linhas: máquina, material, mão de obra e tempo."
                  />
                )}
              </TabsContent>

              <TabsContent value="steps" className="mt-0 p-6">
                {ready ? (
                  <ProcessEditor id={processId!} embedded section="steps" />
                ) : (
                  <AfterSave
                    title="As etapas aparecem depois de salvar"
                    text="Aqui ficam as etapas que costumam vir antes e depois deste processo, como sugestão ao montar o produto."
                  />
                )}
              </TabsContent>
            </ScrollArea>
          </Tabs>
        </DialogBody>
        <DialogFooter className="sm:justify-between">
          <div>
            {ready && detail && (
              <PermissionGate permissions={EDIT}>
                <Button
                  type="button"
                  variant={
                    detail.meta.active ? 'errorOutline' : 'successOutline'
                  }
                  onClick={() => setInactivateOpen(true)}
                >
                  {detail.meta.active ? 'Inativar' : 'Reativar'}
                </Button>
              </PermissionGate>
            )}
          </div>
          <div className="space-x-4">
            <Button
              type="button"
              variant="neutralOutline"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            {!editMode ? (
              <Button
                type="button"
                RightIcon={IconCircleCheck}
                isLoading={saving}
                disabled={!name.trim() || !sector || priceCents === null}
                onClick={save}
              >
                Salvar
              </Button>
            ) : (
              <PermissionGate permissions={EDIT}>
                <Button
                  type="button"
                  RightIcon={IconCircleCheck}
                  isLoading={saving}
                  disabled={!ready}
                  onClick={saveEdit}
                >
                  Salvar
                </Button>
              </PermissionGate>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
      {ready && detail && (
        <InactivateProcessDialog
          process={{
            id: detail.id,
            name: detail.block.name,
            active: detail.meta.active,
          }}
          open={inactivateOpen}
          onOpenChange={setInactivateOpen}
        />
      )}
    </Dialog>
  )
}

// O mesmo gatilho do produto: botão cheio para criar, lápis para editar
export function NewProcessTriggerButton({
  editMode,
  onOpenChange,
}: {
  editMode?: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Button
      type="button"
      variant={editMode ? 'neutralGhost' : 'default'}
      size={editMode ? 'icon' : 'default'}
      RightIcon={editMode ? IconPencil : IconPlus}
      onClick={() => onOpenChange(true)}
    >
      {editMode ? '' : 'Novo processo'}
    </Button>
  )
}
