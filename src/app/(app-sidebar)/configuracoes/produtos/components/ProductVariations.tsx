'use client'

// Variações do produto do LITE em diante (PV-6, decidido em 05/10/2026;
// plano revisto em 27/10/2026): o mesmo produto em tamanhos ou cores (P, M,
// G; 4x0, 4x1, 4x4), cada um com o seu preço. Sem isso, o mesmo produto acaba cadastrado várias vezes. Na venda, o
// vendedor escolhe a variação. No PRO, a composição aprofunda as mesmas
// variações. Cada variação tem os seus valores por quantidade (correção do
// LITE, 11/11/2026): a camiseta P com uma tabela, a M com outra; desde
// 15/12/2026 eles são digitados no botão "Tabelar por quantidade" do
// cadastro (PriceTableDialog), e não mais dentro de cada variação. Com
// Papéis no plano, cada variação aponta o seu papel (GR-0): o cartão em
// couché 300 e em reciclado é o mesmo produto, e o orçamento conta as folhas
// do papel escolhido (12/11/2026).

import { PrintDefaultsButton } from '../[id]/composicao/components/PrintDefaultsButton'
import { InfoHint } from '@/components/common/InfoHint'
import { useEffect, useRef, useState, type MutableRefObject } from 'react'

// UI
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { usePapers } from '@/hooks/queries/usePapers'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ActionButton } from '@/components/common/ActionButton'
import { PermissionGate } from '@/components/common/PermissionGate'

// Types
import type { UnitKind } from '../[id]/composicao/assembly'
import { unitSymbol } from '../[id]/composicao/assembly'

// Components
import { PrintPriceGrid, PrintSelection } from './PrintPriceGrid'
import { VariationsGenerator } from './VariationsGenerator'
import { RequiredMark } from '@/components/ui/label'
import { PriceTableDialog } from './PriceTableDialog'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { PRINT_COLORS } from '@/app/(app-sidebar)/vendas/orcamentos/components/QuotationItems/PaperColorsPicker'

// Actions
import {
  getPriceGrid,
  getProductVariations,
  saveProductVariations,
} from '@/actions/product-variations'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { FEATURES } from '@/consts/features'

// Third-party
import { toast } from 'sonner'
import { useQuery, useQueryClient } from '@tanstack/react-query'

// Icons
import { IconTrash, IconPlus, IconTable } from '@tabler/icons-react'

const EDIT = ['product_settings:products:edit']

type Row = {
  id?: string
  name: string
  unitPrice: number | null
  hasOwnTiers?: boolean
  paper?: { id: string; name: string } | null
  colors?: string | null
}

const NO_PAPER = 'none'
const NO_COLORS = 'none'

interface Props {
  // Nulo no cadastro novo: as linhas ficam na tela e são gravadas depois que
  // o produto existe (27/10/2026)
  productId: string | null
  unitKind: string
  onLocalChange?: (rows: Row[]) => void
  // Quantas variações há: com elas, a tabela de faixas do produto sai
  onCountChange?: (count: number) => void
  // O papel da variação só no produto de impressão em folha (18/11/2026):
  // na letra caixa ou na lona, o campo não tem sentido
  showPaper?: boolean
  // O produto de gráfica rápida (20/12/2026): no lugar da lista de
  // variações, a pessoa marca formatos, cores e papéis e digita o preço de
  // cada combinação na tabela
  printGrid?: boolean
  // Só a tabela de preços (20/12/2026): aberta pela lista de produtos, sem
  // a escolha de formatos, cores e papéis, que fica no cadastro
  tableOnly?: boolean
  // Abre a tabela de preços numa janela (20/12/2026): no cadastro ela não
  // fica aberta
  onOpenTable?: () => void
  // O botão da tabela fica fora deste bloco, no cadastro (21/12/2026)
  hideTableButton?: boolean
  // Quantas combinações há e quantas já têm preço
  onPricedChange?: (priced: number, combinations: number) => void
  // O botão Salvar da janela da tabela (21/12/2026): grava o que está na
  // tela e diz se deu certo
  saveRef?: MutableRefObject<(() => Promise<boolean>) | null>
}

export function ProductVariations({
  productId,
  unitKind,
  onLocalChange,
  onCountChange,
  showPaper = true,
  printGrid = false,
  tableOnly = false,
  onOpenTable,
  hideTableButton = false,
  onPricedChange,
  saveRef,
}: Props) {
  const queryClient = useQueryClient()
  const { data } = useQuery({
    enabled: !!productId,
    queryKey: ['product-variations', productId],
    queryFn: () => getProductVariations({ productId: productId as string }),
  })
  const saved = data?.data || []
  const [rows, setRows] = useState<Row[]>([])
  const { active: papersInPlan, papers } = usePapers()
  // Escondido, o papel não vai na gravação (indefinido não mexe no que já
  // estiver gravado)
  const withPapers = papersInPlan && showPaper
  // A tabela de papel e cores da gráfica rápida, numa sanfona
  const grid = withPapers && printGrid
  // No PRO, o custo e o sugerido de cada combinação vêm da composição
  const { hasFeature } = usePlanFeatures()
  const { data: costGrid } = useQuery({
    enabled: grid && !!productId && hasFeature(FEATURES.COSTS.COST_BASE),
    queryKey: ['price-grid', productId, 'unit'],
    queryFn: () =>
      getPriceGrid({ productId: productId as string, quantities: [1] }),
  })
  const costs = costGrid?.available
    ? Object.fromEntries(
        costGrid.rows
          .filter((row) => row.variationId && row.cells[0])
          .map((row) => [
            row.variationId as string,
            {
              unitCost: row.cells[0].unitCost,
              suggested: row.cells[0].suggestedUnitPrice,
            },
          ]),
      )
    : undefined
  // O papel com o preço por quantidade aberto (o lápis da linha)
  const [localTableOpen, setLocalTableOpen] = useState(false)
  const [tiersOf, setTiersOf] = useState<{
    name: string
    variationIds: string[]
  } | null>(null)

  useEffect(() => {
    onCountChange?.(rows.length)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows.length])

  useEffect(() => {
    setRows(saved)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(saved)])

  const unit = unitSymbol[(unitKind as UnitKind) || 'UNITY'] || 'un'

  // Uma gravação por vez: o sair do campo e o botão Salvar não se cruzam
  const saving = useRef<Promise<unknown>>(Promise.resolve())
  const persist = (next: Row[]): Promise<boolean> => {
    const run = saving.current.then(() => store(next))
    saving.current = run.catch(() => false)
    return run
  }
  const store = async (next: Row[]): Promise<boolean> => {
    setRows(next)
    if (!productId) {
      onLocalChange?.(next)
      return true
    }
    const res = await saveProductVariations({
      productId,
      variations: next.map(({ id, name, unitPrice, paper, colors }) => ({
        id,
        name,
        unitPrice,
        // O papel e as cores só vão com Papéis no plano: sem o recurso, a
        // API recusa o papel
        ...(withPapers
          ? { paperId: paper?.id ?? null, colors: colors ?? null }
          : {}),
      })),
    })
    if (!res.success) {
      toast.error(res.message)
      return false
    }
    queryClient.invalidateQueries({
      queryKey: ['product-variations', productId],
    })
    return true
  }
  if (saveRef) saveRef.current = () => persist(rows)

  const update = (index: number, patch: Partial<Row>) =>
    setRows((current) =>
      current.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    )

  const printCombos = rows.filter((row) => row.paper?.id && row.colors)
  const combinations = printCombos.length
  const priced = printCombos.filter((row) => row.unitPrice !== null).length
  useEffect(() => {
    onPricedChange?.(priced, combinations)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [priced, combinations])
  // Com o produto salvo, a janela é a do cadastro; antes de salvar, a tabela
  // abre aqui mesmo, com as linhas que ainda estão só na tela
  const canOpenTable = productId ? !!onOpenTable : true
  const tablePapers = Array.from(
    new Set(printCombos.map((row) => row.paper!.name)),
  )
  // Na gráfica, a combinação de papel e cores vai para a tabela; na lista
  // fica só a variação antiga, sem papel ou sem cores
  const listed = rows
    .map((row, index) => ({ row, index }))
    .filter(({ row }) => !(grid && row.paper?.id && row.colors))

  return (
    <TooltipProvider>
      <div className="w-full space-y-3">
        <div
          className={
            tableOnly
              ? 'hidden'
              : 'flex flex-wrap items-start justify-between gap-3'
          }
        >
          <div className="flex items-center gap-1.5">
            <h4 className="type-card-title">
              {grid ? 'Papéis e cores' : 'Variações'}
              {grid ? <RequiredMark /> : null}
            </h4>
            {grid ? (
              <InfoHint title="Papéis e cores">
                <p>
                  Marque os formatos, as cores e os papéis em que este produto é
                  vendido. Cada combinação entra na tabela de preços.
                </p>
                <p>
                  Digite o preço de venda de cada combinação. A que ficar em
                  branco usa o valor do produto; sem ele, não fica à venda.
                </p>
                <p>
                  No orçamento, o vendedor escolhe o papel e as cores ao lançar
                  o item.
                </p>
              </InfoHint>
            ) : null}
            {/* O padrão da gráfica (sangria e folhas de acerto) fica onde é
                usado, também no LITE (Maicol, 19 e 21/12/2026) */}
            {grid ? <PrintDefaultsButton /> : null}
            {grid ? null : (
              <InfoHint title="Variações">
                <p>
                  O mesmo produto em versões diferentes, como os tamanhos P, M e
                  G ou as cores 4x0, 4x1 e 4x4.
                </p>
                <p>
                  Cada variação pode ter o seu preço. Variação sem preço usa o
                  valor do produto. O preço por quantidade de cada uma fica no
                  botão Tabelar por quantidade, ao lado do valor do produto.
                </p>
                <p>
                  No orçamento, o vendedor escolhe a variação ao lançar o item.
                </p>
              </InfoHint>
            )}
          </div>
          <PermissionGate permissions={EDIT}>
            {/* O offset continua gerando as variações por papel e cores */}
            {withPapers && !grid ? (
              <VariationsGenerator
                papers={papers}
                existing={rows}
                onGenerate={(created) => persist([...rows, ...created])}
              />
            ) : null}
            {/* Na gráfica as combinações entram pela escolha de formatos,
                cores e papéis. O botão fica para quem já tem variação
                solta, cadastrada antes da tabela */}
            {grid && listed.length === 0 ? null : (
              <Button
                type="button"
                size="sm"
                variant="neutralOutline"
                LeftIcon={IconPlus}
                onClick={() =>
                  persist([
                    ...rows,
                    { name: `Variação ${rows.length + 1}`, unitPrice: null },
                  ])
                }
              >
                Nova variação
              </Button>
            )}
          </PermissionGate>
        </div>

        {grid ? (
          <>
            {tableOnly ? null : (
              <PrintSelection rows={rows} papers={papers} onPersist={persist} />
            )}
            {tableOnly && combinations > 0 ? (
              <PrintPriceGrid
                rows={rows}
                papers={papers}
                unit={unit}
                onChange={update}
                onPersist={persist}
                costs={costs}
                onTiers={
                  productId
                    ? (paper, variationIds) =>
                        setTiersOf({ name: paper.name, variationIds })
                    : undefined
                }
              />
            ) : combinations > 0 ? (
              // A tabela de preços não fica aberta dentro do cadastro (Maicol,
              // 20/12/2026): um espaço para clicar abre a tabela
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900">
                    {combinations === 1
                      ? 'Tabela de preços: 1 combinação'
                      : `Tabela de preços: ${combinations} combinações`}
                  </p>
                  <p className="text-xs text-gray">
                    {canOpenTable || hideTableButton
                      ? priced === combinations
                        ? 'Todas com preço.'
                        : priced === 0
                          ? 'Nenhuma com preço ainda.'
                          : `${priced} com preço e ${combinations - priced} em branco.`
                      : ''}
                  </p>
                  <p className="mt-1 text-xs text-gray">
                    {`Papéis: ${tablePapers.join(', ')}`}
                  </p>
                </div>
                {canOpenTable && !hideTableButton ? (
                  <Button
                    type="button"
                    variant="neutralOutline"
                    LeftIcon={IconTable}
                    onClick={() =>
                      productId && onOpenTable
                        ? onOpenTable()
                        : setLocalTableOpen(true)
                    }
                  >
                    Abrir tabela de preços
                  </Button>
                ) : null}
                {/* No produto ainda não salvo (Maicol, 20/12/2026), a tabela
                    abre com o que foi marcado, e os preços digitados seguem
                    com o produto ao salvar */}
                <Dialog open={localTableOpen} onOpenChange={setLocalTableOpen}>
                  <DialogContent className="sm:max-w-[min(900px,95vw)]">
                    <DialogHeader>
                      <DialogTitle>Tabela de preços</DialogTitle>
                      <DialogDescription>
                        O preço de venda de cada papel e cor. Os preços são
                        gravados quando você salvar o produto.
                      </DialogDescription>
                    </DialogHeader>
                    <DialogBody className="max-h-[calc(100dvh-260px)] overflow-y-auto">
                      <PrintPriceGrid
                        rows={rows}
                        papers={papers}
                        unit={unit}
                        onChange={update}
                        onPersist={persist}
                      />
                    </DialogBody>
                    <DialogFooter>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setLocalTableOpen(false)}
                      >
                        Fechar
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            ) : null}
            {productId && tiersOf ? (
              <PriceTableDialog
                open
                onOpenChange={(open) => {
                  if (!open) setTiersOf(null)
                }}
                productId={productId}
                productName={tiersOf.name}
                basePriceCents={0}
                onlyVariationIds={tiersOf.variationIds}
              />
            ) : null}
          </>
        ) : null}

        {!tableOnly && listed.length > 0 && (
          <div className="space-y-2">
            {grid ? (
              <p className="text-sm font-medium text-gray-700">
                Outras variações
              </p>
            ) : null}
            {listed.map(({ row, index }) => (
              <div key={row.id || index} className="space-y-2">
                <div className="flex flex-wrap items-end gap-3">
                  <div className="flex flex-[1_0_200px] flex-col gap-1.5">
                    <label
                      htmlFor={`variation-name-${index}`}
                      className="text-sm font-medium text-gray-700"
                    >
                      Nome
                    </label>
                    <Input
                      id={`variation-name-${index}`}
                      value={row.name}
                      placeholder="Ex.: P, 4x0"
                      onChange={(event) =>
                        update(index, { name: event.target.value })
                      }
                      onBlur={() => persist(rows)}
                    />
                  </div>
                  <div className="flex flex-[1_0_180px] flex-col gap-1.5">
                    <label
                      htmlFor={`variation-price-${index}`}
                      className="text-sm font-medium text-gray-700"
                    >
                      Preço de venda por {unit}
                    </label>
                    <PermissionGate
                      permissions={['values:values:view']}
                      fallback={<span>••••••</span>}
                    >
                      <Input
                        id={`variation-price-${index}`}
                        type="number"
                        min={0}
                        step="0.01"
                        placeholder="Valor do produto"
                        startAdornment={<span className="text-sm">R$</span>}
                        value={
                          row.unitPrice === null ? '' : row.unitPrice / 100
                        }
                        onChange={(event) =>
                          update(index, {
                            unitPrice:
                              event.target.value === ''
                                ? null
                                : Math.round(Number(event.target.value) * 100),
                          })
                        }
                        onBlur={() => persist(rows)}
                      />
                    </PermissionGate>
                  </div>
                  {withPapers ? (
                    <div className="flex flex-[1_0_200px] flex-col gap-1.5">
                      <label
                        htmlFor={`variation-paper-${index}`}
                        className="text-sm font-medium text-gray-700"
                      >
                        Papel
                      </label>
                      <Select
                        value={row.paper?.id ?? NO_PAPER}
                        onValueChange={(value) => {
                          const paper = papers.find((item) => item.id === value)
                          persist(
                            rows.map((item, i) =>
                              i === index
                                ? {
                                    ...item,
                                    paper: paper
                                      ? { id: paper.id, name: paper.name }
                                      : null,
                                  }
                                : item,
                            ),
                          )
                        }}
                      >
                        <SelectTrigger id={`variation-paper-${index}`}>
                          <SelectValue placeholder="Sem papel" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={NO_PAPER}>Sem papel</SelectItem>
                          {papers.map((paper) => (
                            <SelectItem key={paper.id} value={paper.id}>
                              {paper.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  ) : null}
                  {withPapers ? (
                    <div className="flex flex-[1_0_160px] flex-col gap-1.5">
                      <label
                        htmlFor={`variation-colors-${index}`}
                        className="text-sm font-medium text-gray-700"
                      >
                        Cores
                      </label>
                      <Select
                        value={row.colors ?? NO_COLORS}
                        onValueChange={(value) =>
                          persist(
                            rows.map((item, i) =>
                              i === index
                                ? {
                                    ...item,
                                    colors: value === NO_COLORS ? null : value,
                                  }
                                : item,
                            ),
                          )
                        }
                      >
                        <SelectTrigger id={`variation-colors-${index}`}>
                          <SelectValue placeholder="Sem cores" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={NO_COLORS}>Sem cores</SelectItem>
                          {PRINT_COLORS.map((item) => (
                            <SelectItem key={item.value} value={item.value}>
                              {item.value}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  ) : null}
                  <PermissionGate permissions={EDIT}>
                    <ActionButton
                      Icon={IconTrash}
                      variant="errorGhost"
                      tooltip={`Remover ${row.name}`}
                      onClick={() =>
                        persist(rows.filter((_, i) => i !== index))
                      }
                    />
                  </PermissionGate>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </TooltipProvider>
  )
}
