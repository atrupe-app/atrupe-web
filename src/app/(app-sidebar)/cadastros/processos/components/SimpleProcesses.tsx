'use client'

// Processos no LITE (Maicol, 29/12/2026): a lista do que a venda acrescenta
// ao item, por etapa de produção, com o preço e as tabelas. É a mesma ficha
// que abre dentro do produto; aqui o processo é criado sem estar ligado a um
// produto, e cada produto escolhe os que oferece.

// React / Next
import { Fragment, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

// UI
import {
  Table,
  TableRow,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableGroupRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { TooltipProvider } from '@/components/ui/tooltip'

// Components
import { Topbar } from '@/components/common/Topbar'
import { ActionButton } from '@/components/common/ActionButton'
import { PermissionGate } from '@/components/common/PermissionGate'
import { TableSkeletonRows } from '@/components/common/TableSkeleton'
import { ListDataTotalEmpty } from '@/components/common/TableEmptyState'
import {
  convertRawToUnitCost,
  convertUnitCostToRaw,
} from '@/components/common/form/global-inputs/products/UnitCostInput'
import { PriceTableDialog } from '@/app/(app-sidebar)/configuracoes/produtos/components/PriceTableDialog'
import { ComplementFormatPriceDialog } from '@/app/(app-sidebar)/configuracoes/produtos/components/ComplementFormatPriceDialog'
import {
  COMPLEMENT_EDIT,
  COMPLEMENT_VALUES,
  ComplementFormDialog,
  NO_STAGE,
  formOf,
  priceText,
  toCents,
  unitShort,
  useStageOptions,
  type ComplementForm,
} from '@/app/(app-sidebar)/configuracoes/produtos/components/ComplementFormDialog'

// Actions / Hooks
import { getDataOld } from '@/actions/_cruds'
import {
  createComplement,
  getAllComplements,
  updateComplement,
  type Complement,
} from '@/actions/product-complements'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { FEATURES } from '@/consts/features'

// Third-party
import { toast } from 'sonner'
import { useQuery, useQueryClient } from '@tanstack/react-query'

// Icons
import {
  IconDimensions,
  IconListCheck,
  IconPencil,
  IconPlus,
  IconTable,
} from '@tabler/icons-react'

const NO_STAGE_LABEL = 'Não passa pela produção'

type GroupsBySector = {
  sectorId: string
  groups: { id: string; name: string }[]
}

export function SimpleProcesses() {
  const queryClient = useQueryClient()
  const router = useRouter()
  const { hasFeature } = usePlanFeatures()
  const hasPapers = hasFeature(FEATURES.PRODUCTS.PAPER_REGISTER)
  // No PRO o cadastro de Processos é o da composição: o endereço leva a ele
  const inComposition = hasFeature(FEATURES.COSTS.COST_BASE)
  useEffect(() => {
    if (inComposition) router.replace('/configuracoes/produtos/processos')
  }, [inComposition, router])

  const { data: processes = [], isLoading } = useQuery({
    queryKey: ['complements'],
    queryFn: () => getAllComplements(),
  })
  // O processo é guardado num grupo de produtos: o do setor da etapa ou, na
  // falta, o primeiro grupo da empresa
  const { data: groups = [] } = useQuery({
    queryKey: ['product-groups-by-sector'],
    queryFn: async (): Promise<GroupsBySector[]> =>
      (
        await getDataOld({
          route: 'productGroupTotalsRouteBySector',
          perPage: '999999',
        })
      )?.data ?? [],
  })
  const stageOptions = useStageOptions()

  const [form, setForm] = useState<ComplementForm | null>(null)
  const [saving, setSaving] = useState(false)
  const [tableOf, setTableOf] = useState<Complement | null>(null)
  const [formatOf, setFormatOf] = useState<Complement | null>(null)

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['product-complements'] })
    queryClient.invalidateQueries({ queryKey: ['complements'] })
  }

  // A etapa sugerida no processo novo: a que já tem mais processos
  const usualStage = () => {
    const count = new Map<string, number>()
    for (const process of processes) {
      const stage = process.stageSectorId
      if (stage && stageOptions.some((option) => option.value === stage))
        count.set(stage, (count.get(stage) ?? 0) + 1)
    }
    const [top] = Array.from(count).sort((a, b) => b[1] - a[1])
    return top?.[0] ?? stageOptions[0]?.value ?? NO_STAGE
  }

  const openNew = () =>
    setForm({
      name: '',
      stage: usualStage(),
      unitKind: 'UNITY',
      price: '',
      followsItem: true,
    })

  const saveForm = async () => {
    if (!form) return
    const name = form.name.trim()
    if (!name) {
      toast.error('Dê um nome ao processo.')
      return
    }
    const cents = toCents(form.price)
    if (cents === null) {
      toast.error('Informe o preço de venda do processo.')
      return
    }
    const stageSectorId = form.stage === NO_STAGE ? null : form.stage
    const current = form.id
      ? processes.find((process) => process.id === form.id)
      : undefined
    const home =
      groups.find(
        (group) => group.sectorId === stageSectorId && group.groups.length,
      ) ?? groups.find((group) => group.groups.length)
    // Sem etapa, o cadastro fica no setor em que já estava ou no do grupo
    const sectorId = stageSectorId ?? current?.sectorId ?? home?.sectorId
    if (!sectorId || (!form.id && !home)) {
      toast.error(
        'Cadastre um grupo de produtos antes de criar o processo. Fica em Cadastros › Produtos, no botão Grupos de produtos.',
      )
      return
    }
    const values = {
      name,
      sectorId,
      stageSectorId,
      unitKind: form.unitKind,
      rawUnitCost: convertUnitCostToRaw(form.unitKind, cents),
      followsItem: form.followsItem,
    }
    setSaving(true)
    const res = form.id
      ? await updateComplement({ id: form.id, values })
      : await createComplement({
          values,
          categoryId: home?.groups[0]?.id ?? '',
        })
    setSaving(false)
    if (!res.success) {
      toast.error(res.message || 'Não foi possível gravar o processo.')
      return
    }
    toast.success(form.id ? 'Processo atualizado' : 'Processo criado')
    setForm(null)
    refresh()
  }

  const stages = Array.from(
    new Set(processes.map((process) => process.stage ?? NO_STAGE_LABEL)),
  ).sort((a, b) =>
    a === NO_STAGE_LABEL ? 1 : b === NO_STAGE_LABEL ? -1 : a.localeCompare(b),
  )

  const newButton = (
    <PermissionGate permissions={COMPLEMENT_EDIT}>
      <Button type="button" LeftIcon={IconPlus} onClick={openNew}>
        Novo processo
      </Button>
    </PermissionGate>
  )

  return (
    <TooltipProvider>
      <div className="space-y-5">
        <Topbar
          title="Processos"
          supportText="O que a venda acrescenta ao item: acabamentos, serviços e despesas."
          primaryCta={newButton}
        />
        <Card>
          {!isLoading && !processes.length ? (
            <ListDataTotalEmpty
              icon={IconListCheck}
              title="Nenhum processo cadastrado"
              description="Cadastre o primeiro processo e depois escolha, em cada produto, os processos que ele oferece"
              cta={newButton}
            />
          ) : (
            <CardContent>
              <Table className="min-w-[640px]">
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead className="w-[40%] min-w-[200px]">
                      Processo
                    </TableHead>
                    <TableHead className="w-[24%]">Preço</TableHead>
                    <TableHead className="w-[20%]">Produtos</TableHead>
                    <TableHead className="w-[16%]" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableSkeletonRows cols={4} />
                  ) : (
                    stages.map((stage) => (
                      <Fragment key={stage}>
                        <TableGroupRow>{stage}</TableGroupRow>
                        {processes
                          .filter(
                            (process) =>
                              (process.stage ?? NO_STAGE_LABEL) === stage,
                          )
                          .map((process) => (
                            <TableRow key={process.id}>
                              <TableCell>
                                <p className="font-medium">{process.name}</p>
                              </TableCell>
                              <TableCell>
                                <PermissionGate
                                  permissions={COMPLEMENT_VALUES}
                                  fallback={<span>••••••</span>}
                                >
                                  <p>{priceText(process)}</p>
                                </PermissionGate>
                                {(process.hasTiers ||
                                  process.hasFormatPrices) && (
                                  <p className="text-sm text-gray">
                                    {process.hasTiers
                                      ? 'Tabelado por quantidade'
                                      : 'Tabelado por tamanho'}
                                  </p>
                                )}
                              </TableCell>
                              <TableCell>
                                {process.usedIn === 0 ? (
                                  <span className="text-gray">Nenhum</span>
                                ) : process.usedIn === 1 ? (
                                  '1 produto'
                                ) : (
                                  `${process.usedIn} produtos`
                                )}
                              </TableCell>
                              <TableCell className="text-right">
                                <PermissionGate permissions={COMPLEMENT_EDIT}>
                                  <div className="flex justify-end gap-1">
                                    <ActionButton
                                      Icon={IconTable}
                                      variant="ghost"
                                      tooltip={`Preço por quantidade de ${process.name}`}
                                      onClick={() => setTableOf(process)}
                                    />
                                    {hasPapers &&
                                      (process.inPrintProduct ||
                                        process.hasFormatPrices) && (
                                        <ActionButton
                                          Icon={IconDimensions}
                                          variant="ghost"
                                          tooltip={`Preço por tamanho da folha de ${process.name}`}
                                          onClick={() => setFormatOf(process)}
                                        />
                                      )}
                                    <ActionButton
                                      Icon={IconPencil}
                                      variant="ghost"
                                      tooltip={`Editar ${process.name}`}
                                      onClick={() => setForm(formOf(process))}
                                    />
                                  </div>
                                </PermissionGate>
                              </TableCell>
                            </TableRow>
                          ))}
                      </Fragment>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          )}
        </Card>
      </div>

      <ComplementFormDialog
        form={form}
        setForm={setForm}
        saving={saving}
        onSave={saveForm}
        stageOptions={stageOptions}
      />

      {tableOf && (
        <PriceTableDialog
          open
          onOpenChange={(open) => {
            if (!open) {
              setTableOf(null)
              refresh()
            }
          }}
          productId={tableOf.id}
          productName={tableOf.name}
          basePriceCents={
            tableOf.unitPrice === null
              ? 0
              : convertRawToUnitCost('UNITY', tableOf.unitPrice)
          }
        />
      )}
      {formatOf && (
        <ComplementFormatPriceDialog
          open
          onOpenChange={(open) => {
            if (!open) {
              setFormatOf(null)
              refresh()
            }
          }}
          complementId={formatOf.id}
          complementName={formatOf.name}
          basePriceCents={formatOf.unitPrice}
          unit={unitShort(formatOf.unitKind)}
        />
      )}
    </TooltipProvider>
  )
}
