'use client'

// React / Next
import { CostNatureHint, CostAccountHint, CostYieldHint } from '../AssetHints'
import { InfoHint } from '@/components/common/InfoHint'
import { Checkbox } from '@/components/ui/checkbox'
import { useEffect, useRef, useState } from 'react'

// UI
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { RequiredMark } from '@/components/ui/label'
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogTitle,
  DialogFooter,
  DialogHeader,
  DialogContent,
  DialogDescription,
} from '@/components/ui/dialog'

// Components
import { SelectBasic } from '@/components/common/form/FormSelect'

// Types
import type { AssetCostItem, AssetRecord, CostNature } from '../../types'

// Actions
import {
  createAssetCost,
  updateAssetCost,
  getAssetAccounts,
} from '@/actions/asset'
import { getCategorySuggestion } from '@/actions/category-suggestion'

// Hooks / Store / Consts
import { formatCurrencyToBrl } from '@/lib/utils'
import { assetUnitShort } from '@/consts/assets'
import { FEATURES } from '@/consts/features'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'

// Third-party
import { toast } from 'sonner'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

// Icons
import { IconPlus } from '@tabler/icons-react'

// O nome do custo comparado com o nome das categorias, sem acento: "Seguro"
// acha "Seguros", "Manutenção" acha "Manutenção de máquinas"
const wordsOf = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length >= 4)

// A primeira palavra do nome pesa mais ("Seguro da máquina" é seguro). No
// empate, vale a categoria que fala do tipo do bem (máquina ou frota)
const CONTEXT: Record<string, string[]> = {
  MACHINES: ['maquina', 'equipamento', 'producao'],
  VEHICLES: ['frota', 'veiculo'],
}

function accountByName<T extends { description: string; group: string }>(
  name: string,
  accounts: T[],
  kind: string,
): T | null {
  const words = wordsOf(name)
  if (!words.length) return null
  const context = CONTEXT[kind] || []
  let best: T | null = null
  let bestScore = 0
  for (const account of accounts) {
    const target = wordsOf(account.description)
    const matched = words.reduce(
      (sum, word, index) =>
        target.some(
          (other) =>
            other === word ||
            (word.length >= 5 && other.startsWith(word.slice(0, 5))),
        )
          ? sum + (index === 0 ? 2 : 1)
          : sum,
      0,
    )
    if (!matched) continue
    const around = wordsOf(`${account.description} ${account.group}`)
    const score =
      matched +
      (context.some((word) => around.some((other) => other.startsWith(word)))
        ? 0.5
        : 0)
    if (score > bestScore) {
      best = account
      bestScore = score
    }
  }
  return best
}

interface Props {
  asset: AssetRecord
  // Com o custo, a mesma janela edita (28/10/2026: custo errado tem conserto)
  cost?: AssetCostItem
  // O grupo em que o "+" foi clicado: a natureza e a configuração já vêm
  initial?: { nature: CostNature; setupId?: string }
  // Controlada de fora (a linha da tabela); sem isso, traz o próprio botão
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

// As três naturezas de custo (P-6). A conta do plano de contas serve ao
// Comparativo (P-17), e o custo mensal é calculado pela regra.
export function CostModal({
  asset,
  cost: editing,
  initial,
  open: openProp,
  onOpenChange,
}: Props) {
  const queryClient = useQueryClient()
  const [innerOpen, setInnerOpen] = useState(false)
  const controlled = openProp !== undefined
  const open = controlled ? openProp : innerOpen
  const setOpen = (value: boolean) =>
    controlled ? onOpenChange?.(value) : setInnerOpen(value)
  const [name, setName] = useState('')
  const [nature, setNature] = useState<CostNature>('FIXED')
  const [unitCost, setUnitCost] = useState('')
  const [yieldAmount, setYieldAmount] = useState('1')
  const [accountId, setAccountId] = useState('none')
  // A natureza do plano de contas escolhida: filtra as categorias
  const [accountGroup, setAccountGroup] = useState('')
  // De onde veio a categoria preenchida pelo sistema; a escolha da pessoa
  // vale sempre e desliga a sugestão
  const [suggested, setSuggested] = useState<'history' | 'name' | null>(null)
  const [chosen, setChosen] = useState(false)
  const [setupId, setSetupId] = useState('')
  const [lastOccurrence, setLastOccurrence] = useState('')
  // A manutenção que bloqueia a agenda da máquina (GP-49 item 6, ELITE)
  const { hasFeature } = usePlanFeatures()
  const canBlock = hasFeature(FEATURES.PRODUCTION.PRODUCTION_MANAGER)
  const [blocksSchedule, setBlocksSchedule] = useState(false)
  const [blockStart, setBlockStart] = useState('08:00')
  const [blockMinutes, setBlockMinutes] = useState('60')

  // Ao abrir pelo "+" de um grupo, a natureza e a configuração são as dele
  const initialNature = initial?.nature
  const initialSetupId = initial?.setupId
  useEffect(() => {
    if (!open || editing || !initialNature) return
    setName('')
    setUnitCost('')
    setYieldAmount('1')
    setAccountId('none')
    setAccountGroup('')
    setSuggested(null)
    setChosen(false)
    setLastOccurrence('')
    setNature(initialNature)
    setSetupId(initialSetupId || '')
  }, [open, editing, initialNature, initialSetupId])

  // Ao abrir para editar, os campos vêm do custo
  useEffect(() => {
    if (!open || !editing) return
    setName(editing.name)
    setNature(editing.nature)
    setUnitCost(String(editing.unitCost / 100))
    setYieldAmount(String(editing.yieldAmount))
    setAccountId(editing.financialNatureId || 'none')
    setAccountGroup('')
    setSetupId(editing.setupId || '')
    setLastOccurrence(editing.lastOccurrence || '')
    setBlocksSchedule(editing.blocksSchedule)
    setBlockStart(editing.blockStart || '08:00')
    setBlockMinutes(String(editing.blockMinutes || 60))
  }, [open, editing])

  // A conta é uma subcategoria de despesa do plano de contas (P-17)
  const { data: accountsData } = useQuery({
    staleTime: Infinity,
    queryKey: ['asset-accounts', 'payable'],
    queryFn: () => getAssetAccounts({ type: 'payable' }),
    enabled: open,
  })
  // Natureza e categoria, como nos lançamentos do financeiro (Maicol,
  // 20/12/2026): a natureza escolhida filtra as categorias
  const allAccounts = accountsData?.data || []
  const accountGroups = Array.from(
    new Set(allAccounts.map((account) => account.group).filter(Boolean)),
  ).map((group) => ({ value: group, label: group }))
  const selectedGroup =
    accountGroup ||
    allAccounts.find((account) => account.id === accountId)?.group ||
    ''
  const accounts = allAccounts
    .filter((account) => account.group === selectedGroup)
    .map((account) => ({ value: account.id, label: account.label }))
  // Empresa sem plano de contas de despesa lança o custo sem a categoria
  const needsAccount = allAccounts.length > 0 && accountId === 'none'

  // A categoria sugerida pelo nome do custo (Maicol, 20/12/2026): primeiro o
  // que a empresa já lançou no financeiro com esse nome; sem histórico, a
  // categoria do plano de contas com nome parecido
  const accountList = accountsData?.data
  useEffect(() => {
    if (!open || editing || chosen || !accountList?.length) return
    const text = name.trim()
    if (text.length < 4) return
    let current = true
    const timer = setTimeout(async () => {
      const apply = (
        found: (typeof accountList)[number] | null | undefined,
        source: 'history' | 'name',
      ) => {
        setAccountGroup(found?.group ?? '')
        setAccountId(found?.id ?? 'none')
        setSuggested(found ? source : null)
      }
      // O nome parecido aparece na hora; sem parecido, a sugestão do nome
      // anterior sai. O histórico do financeiro, quando chega, vale mais
      apply(accountByName(text, accountList, asset.kind), 'name')
      const result = await getCategorySuggestion({
        type: 'payable',
        description: text,
      })
      if (!current) return
      const fromHistory = accountList.find(
        (account) => account.id === result?.suggestion?.subCategoryId,
      )
      if (fromHistory) apply(fromHistory, 'history')
    }, 600)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [open, editing, chosen, name, accountList, asset.kind])

  const isFixed = nature === 'FIXED'
  // O variável da configuração produtiva aponta para uma delas e usa a
  // produtividade dela (P-19)
  const isSetup = nature === 'SETUP_VARIABLE'
  const setup = asset.setups.find((item) => item.id === setupId)
  const productivity = isSetup
    ? setup?.monthlyProductivity || 0
    : asset.monthlyProductivity || 0
  const unit = asset.unit ? assetUnitShort[asset.unit] : 'unidade'
  const cost = Math.round(Number(unitCost || 0) * 100)
  const amount = Number(yieldAmount || 1)

  const monthlyCost = isFixed
    ? Math.round(cost / (amount || 1))
    : Math.round((cost / (amount || 1)) * productivity)

  // Trava na hora do clique: o `isPending` só desliga o botão depois que a
  // tela redesenha, e dois cliques seguidos lançavam o custo duas vezes
  // (29/12/2026)
  const saving = useRef(false)
  const { mutate, isPending } = useMutation({
    mutationFn: () => {
      const values = {
        name,
        nature,
        unitCost: cost,
        yieldAmount: amount,
        financialNatureId: accountId === 'none' ? null : accountId,
        lastOccurrence: lastOccurrence || null,
        setupId: isSetup ? setupId || null : null,
        ...(canBlock && {
          blocksSchedule: isFixed && blocksSchedule,
          blockStart,
          blockMinutes: Number(blockMinutes) || null,
        }),
      }
      return editing
        ? updateAssetCost({
            assetId: asset.id,
            costId: editing.id,
            cost: values,
          })
        : createAssetCost({ assetId: asset.id, cost: values })
    },
    onSuccess: (response) => {
      if (!response.success) return toast.error(response.message)

      toast.success(editing ? 'Custo atualizado' : 'Custo lançado')
      queryClient.invalidateQueries({ queryKey: ['asset', asset.id] })
      queryClient.invalidateQueries({ queryKey: ['assets'] })
      setName('')
      setUnitCost('')
      setSetupId('')
      setOpen(false)
    },
    onError: () =>
      toast.error(
        editing ? 'Erro ao salvar o custo' : 'Erro ao lançar o custo',
      ),
    onSettled: () => {
      saving.current = false
    },
  })
  const save = () => {
    if (saving.current) return
    saving.current = true
    mutate()
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!controlled && (
        <Button
          variant="neutralOutline"
          LeftIcon={IconPlus}
          onClick={() => setOpen(true)}
        >
          Novo custo
        </Button>
      )}
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <div className="flex items-center gap-4">
            <DialogTitle>
              {editing
                ? isFixed
                  ? 'Editar custo fixo'
                  : 'Editar custo variável'
                : isFixed
                  ? 'Incluir custo fixo'
                  : 'Incluir custo variável'}
            </DialogTitle>
            <DialogDescription className="sr-only">
              Lance um custo fixo ou variável do bem.
            </DialogDescription>
          </div>
        </DialogHeader>
        <DialogBody className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="cost-name" className="text-sm font-medium">
              Nome do custo
              <RequiredMark />
            </label>
            <Input
              id="cost-name"
              value={name}
              placeholder="Ex.: Tinta, manutenção preventiva"
              onChange={(event) => setName(event.target.value)}
            />
          </div>

          {isSetup && (editing || !initialSetupId) && (
            <SelectBasic
              name="setup"
              label="Configuração produtiva"
              requiredMark
              value={setupId}
              onChange={setSetupId}
              options={asset.setups.map((item) => ({
                value: item.id,
                label: item.name,
              }))}
              emptyMessage="Cadastre uma configuração produtiva antes"
            />
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="cost-value" className="text-sm font-medium">
                Valor
                <RequiredMark />
              </label>
              <Input
                id="cost-value"
                type="number"
                min={0}
                step="0.01"
                startAdornment={<span className="text-sm">R$</span>}
                value={unitCost}
                onChange={(event) => setUnitCost(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <label htmlFor="cost-yield" className="text-sm font-medium">
                  {isFixed ? 'A cada quantos meses' : `Rende quantos ${unit}`}
                </label>
                <CostYieldHint fixed={isFixed} />
              </div>
              <Input
                id="cost-yield"
                type="number"
                min={1}
                step="0.01"
                value={yieldAmount}
                onChange={(event) => setYieldAmount(event.target.value)}
              />
            </div>
          </div>

          {allAccounts.length > 0 && (
            <div className="grid grid-cols-2 gap-4">
              <SelectBasic
                name="account-group"
                label="Natureza"
                requiredMark
                labelSuffix={<CostNatureHint />}
                placeholder="Natureza"
                value={selectedGroup}
                onChange={(value) => {
                  setAccountGroup(value)
                  setAccountId('none')
                  setChosen(true)
                  setSuggested(null)
                }}
                options={accountGroups}
              />
              <SelectBasic
                name="account"
                label="Categoria"
                requiredMark
                labelSuffix={<CostAccountHint />}
                placeholder="Categoria"
                value={accountId === 'none' ? '' : accountId}
                onChange={(value) => {
                  setAccountId(value)
                  setChosen(true)
                  setSuggested(null)
                }}
                options={accounts}
                emptyMessage="Escolha a natureza antes"
              />
              {suggested && (
                <p className="col-span-2 text-xs text-gray">
                  {suggested === 'history'
                    ? 'Natureza e categoria sugeridas pelo que a empresa já lançou no financeiro. Troque se não for.'
                    : 'Natureza e categoria sugeridas pelo nome do custo. Troque se não for.'}
                </p>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <label htmlFor="cost-date" className="text-sm font-medium">
                Última ocorrência
              </label>
              <InfoHint title="Próxima data">
                <p>
                  Serve para o sistema avisar quando a próxima troca, manutenção
                  ou pagamento estiver chegando.
                </p>
              </InfoHint>
            </div>
            <Input
              id="cost-date"
              type="date"
              value={lastOccurrence}
              onChange={(event) => setLastOccurrence(event.target.value)}
            />
          </div>

          {canBlock && isFixed && (
            <div className="space-y-3 rounded-lg border border-gray-200 p-3">
              <label className="flex items-center gap-2 text-sm font-medium">
                <Checkbox
                  checked={blocksSchedule}
                  onCheckedChange={(value) => setBlocksSchedule(value === true)}
                />
                Bloqueia a agenda da máquina
                <InfoHint title="Manutenção na agenda">
                  <p>
                    Na próxima data (a última ocorrência mais a periodicidade),
                    a fila do setor não põe trabalho na máquina nesse horário.
                  </p>
                </InfoHint>
              </label>
              {blocksSchedule && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="cost-block-start"
                      className="text-sm font-medium"
                    >
                      Início
                    </label>
                    <Input
                      id="cost-block-start"
                      type="time"
                      value={blockStart}
                      onChange={(event) => setBlockStart(event.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="cost-block-minutes"
                      className="text-sm font-medium"
                    >
                      Duração (min)
                    </label>
                    <Input
                      id="cost-block-minutes"
                      type="number"
                      min={1}
                      value={blockMinutes}
                      onChange={(event) => setBlockMinutes(event.target.value)}
                    />
                  </div>
                  {!lastOccurrence && (
                    <p className="col-span-2 text-xs text-warning-700">
                      Informe a última ocorrência para o sistema saber a próxima
                      data.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="rounded-lg border border-gray-200 p-3">
            <p className="text-sm text-gray">Custo mensal estimado</p>
            <p className="text-lg font-semibold text-gray-900">
              {productivity || isFixed
                ? formatCurrencyToBrl(monthlyCost)
                : 'Não calculado'}
            </p>
            <p className="text-sm text-gray">
              {isFixed
                ? 'O valor é diluído pela periodicidade informada.'
                : `Multiplicado pelo volume mensal previsto ${isSetup ? 'da configuração' : 'do bem'} (${productivity} ${unit}/mês).`}
            </p>
          </div>
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="neutralOutline">
              Cancelar
            </Button>
          </DialogClose>
          <Button
            isLoading={isPending}
            disabled={
              !name || !unitCost || (isSetup && !setupId) || needsAccount
            }
            onClick={save}
          >
            {editing ? 'Salvar' : 'Lançar custo'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
