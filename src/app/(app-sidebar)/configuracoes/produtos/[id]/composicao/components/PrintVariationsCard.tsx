'use client'

// Gráfica rápida no PRO (Maicol, 18/12/2026): a tabela de papel e cores do
// produto. Cada combinação é uma variação do produto, sem composição
// própria: usa a composição padrão, com o papel e as cores dela. A tabela de
// valores mostra o custo, o sugerido e a margem de cada combinação em cada
// quantidade.
//
// A tabela nasce da composição (Maicol, 20/12/2026): a impressora entra
// pela máquina e os papéis por Acrescentar › Material, como em qualquer
// produto. Com os dois, o servidor cria as combinações (cada papel com as
// cores que a impressora vende) e aqui a pessoa desmarca a que este produto
// não vende. Os papéis não são da máquina: o patrimônio guarda o custo e as
// configurações.
//
// Aparece na empresa que trabalha com gráfica rápida, no produto do tipo
// Gráfica (Maicol, 19/12/2026): ele nasce como impresso. Antes de escolher a
// impressora, o quadro pede só ela. A engrenagem do canto abre o padrão da
// gráfica (sangria e folhas de acerto), que é da empresa. O produto antigo
// com linha de folha na composição continua vendo o quadro.

// React
import { useEffect, useState } from 'react'

// Next
import Link from 'next/link'

// UI
import { Button } from '@/components/ui/button'
import {
  Card,
  CardTitle,
  CardHeader,
  CardContent,
  CardDescription,
} from '@/components/ui/card'

// Components
import { PermissionGate } from '@/components/common/PermissionGate'
import { SelectBasic } from '@/components/common/form/FormSelect'
import { InfoHint } from '@/components/common/InfoHint'
import { Input } from '@/components/ui/input'
import { PriceTableDialog } from '../../../components/PriceTableDialog'
import { PrintDefaultsButton } from './PrintDefaultsButton'
import { ProductVariations } from '../../../components/ProductVariations'

// Actions / Hooks
import { createItemNew, getItem, updateItemNew } from '@/actions/_cruds'
import {
  getProductVariations,
  type ProductVariationItem,
} from '@/actions/product-variations'
import { usePapers } from '@/hooks/queries/usePapers'

// Consts
import type { SheetFormat } from '@/app/(app-sidebar)/cadastros/papeis/types'

// Third-party
import { toast } from 'sonner'
import { useQuery, useQueryClient } from '@tanstack/react-query'

// Icons
import { IconPlus, IconTable } from '@tabler/icons-react'

const EDIT = ['product_settings:products:edit']
const FORMAT_ORDER: SheetFormat[] = ['A4', 'A3', 'SRA3', 'A3_PLUS', 'CUSTOM']
const SHEET_FORMULAS = ['SHEET_YIELD', 'PRINT_COLOR', 'PRINT_BLACK']

type PrinterOffer = {
  // O produto do tipo Gráfica
  printProduct?: boolean
  // O tamanho final da peça, em mm; nulo é a folha inteira
  size?: { width: number; height: number } | null
  hasPrintLine: boolean
  machine: { id: string; name: string } | null
  configured: boolean
  colors: string[]
  paperIds: string[]
}

type SheetAssembly = {
  name?: string
  unitPrice?: number | null
  blocks?: { lines?: { formula?: string }[] }[]
}

export function PrintVariationsCard({
  productId,
  onChanged,
}: {
  productId: string
  onChanged?: () => void
}) {
  const queryClient = useQueryClient()
  const { papers: allPapers } = usePapers()

  const { data: lines } = useQuery({
    staleTime: 60_000,
    queryKey: ['company-business-lines'],
    queryFn: async () => {
      const res = await getItem({ route: '/company/business-lines' })
      return res.success ? res.data : null
    },
  })
  const { data: assembly } = useQuery({
    queryKey: ['assembly-sheet', productId],
    queryFn: async () => {
      const res = await getItem({ route: `/product/${productId}/assembly` })
      return res.success ? (res.data as SheetAssembly) : null
    },
  })
  const { data: variationsRes } = useQuery({
    queryKey: ['product-variations', productId],
    queryFn: () => getProductVariations({ productId }),
  })
  const rows: ProductVariationItem[] = variationsRes?.data || []
  // As cores vêm de como a impressora vende (patrimônio); os papéis, da
  // linha de material da composição (20/12/2026)
  const { data: printer } = useQuery({
    queryKey: ['product-digital-print', productId],
    queryFn: async () => {
      const res = await getItem({
        route: `/product/${productId}/digital-print`,
      })
      return res.success ? (res.data as PrinterOffer) : null
    },
  })

  const [saving, setSaving] = useState(false)
  const [tableOpen, setTableOpen] = useState(false)
  // O tamanho final da peça (19/12/2026): em branco, a peça é a folha
  const [pieceW, setPieceW] = useState('')
  const [pieceH, setPieceH] = useState('')
  const savedW = printer?.size?.width ?? null
  const savedH = printer?.size?.height ?? null
  useEffect(() => {
    setPieceW(savedW === null ? '' : String(savedW))
    setPieceH(savedH === null ? '' : String(savedH))
  }, [savedW, savedH])
  // A impressora do produto do tipo Gráfica que ainda não tem a impressão
  const needsPrinter = !!printer?.printProduct && !printer.hasPrintLine
  const [printerPick, setPrinterPick] = useState('')
  const { data: printerOptions } = useQuery({
    queryKey: ['product-printers', productId],
    enabled: needsPrinter,
    queryFn: async () => {
      const res = await getItem({
        route: `/product/${productId}/assembly/printer`,
      })
      return res.success
        ? ((res.data as { data?: { resourceId: string; name: string }[] })
            .data ?? [])
        : []
    },
  })

  const hasSheetLine = (assembly?.blocks || []).some((block) =>
    (block.lines || []).some((line) =>
      SHEET_FORMULAS.includes(line.formula || ''),
    ),
  )
  const printProduct = !!printer?.printProduct
  if (!lines?.worksWithQuickPrint) return null
  if (!printProduct && (!hasSheetLine || allPapers.length === 0)) return null

  const refresh = () => {
    for (const key of [
      'product-digital-print',
      'product-printers',
      'assembly-sheet',
      'assembly',
    ]) {
      queryClient.invalidateQueries({ queryKey: [key, productId] })
    }
    onChanged?.()
  }

  const mm = (value: string) =>
    value.trim() === '' ? null : Number(value.replace(',', '.'))
  const sizeChanged = mm(pieceW) !== savedW || mm(pieceH) !== savedH
  const saveSize = async () => {
    const width = mm(pieceW)
    const height = mm(pieceH)
    if ((width === null) !== (height === null)) {
      toast.error('Informe a largura e a altura, ou deixe as duas em branco.')
      return
    }
    setSaving(true)
    const res = await updateItemNew({
      route: `/product/${productId}/digital-print/size`,
      data: { width, height },
    })
    setSaving(false)
    if (!res.success) {
      toast.error(res.message || 'Não foi possível gravar o tamanho.')
      return
    }
    toast.success('Tamanho final salvo')
    for (const key of ['price-table', 'price-grid']) {
      queryClient.invalidateQueries({ queryKey: [key, productId] })
    }
    refresh()
  }

  const startPrint = async () => {
    if (!printerPick) return
    setSaving(true)
    const res = await createItemNew({
      route: `/product/${productId}/assembly/print`,
      data: { resourceId: printerPick },
    })
    setSaving(false)
    if (!res.success) {
      toast.error(res.message || 'Não foi possível acrescentar a impressão.')
      return
    }
    setPrinterPick('')
    toast.success('Impressão acrescentada à composição')
    refresh()
  }

  const formatOf = (paper?: { sheetFormat?: string | null }) =>
    ((paper?.sheetFormat as SheetFormat) || 'CUSTOM') as SheetFormat
  const printRows = rows.filter((row) => row.paper?.id && row.colors)
  const usedPapers = new Set(printRows.map((row) => row.paper!.id))
  // Os papéis da composição; o que saiu dela e ainda tem combinação fica à
  // vista, para poder ser desmarcado
  const linePapers = new Set(printer?.paperIds || [])
  const rank = (paper?: { sheetFormat?: string | null }) =>
    FORMAT_ORDER.indexOf(formatOf(paper))
  const papers = allPapers
    .filter((paper) => linePapers.has(paper.id) || usedPapers.has(paper.id))
    .sort((x, y) => rank(x) - rank(y) || x.name.localeCompare(y.name))
  const total = printRows.length

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle>Papéis e cores</CardTitle>
          <CardDescription>
            {needsPrinter
              ? 'Escolha a impressora para começar. Depois acrescente os papéis na composição.'
              : 'O preço de venda de cada papel e cor, com o custo da composição embaixo. O lápis da linha abre o preço por quantidade.'}
          </CardDescription>
          {printer?.machine && !printer.configured && (
            <p className="mt-1 text-sm text-gray">
              {`A impressora ${printer.machine.name} ainda não diz como vende a impressão. Configure na seção Impressão da máquina: `}
              <Link
                href="/configuracoes/empresa-e-sistema/patrimonios"
                target="_blank"
                className="font-medium text-brand-700 hover:underline"
              >
                Patrimônios
              </Link>
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* A tabela aparece quando há combinação (18/12/2026) */}
          {total > 0 && (
            <Button
              type="button"
              variant="neutralOutline"
              LeftIcon={IconTable}
              onClick={() => setTableOpen(true)}
            >
              {total === 1
                ? 'Tabela de valores: 1 combinação'
                : `Tabela de valores: ${total} combinações`}
            </Button>
          )}
          <PrintDefaultsButton onSaved={refresh} />
        </div>
      </CardHeader>
      <CardContent className="px-6 pb-6">
        <PermissionGate permissions={EDIT}>
          {printProduct && (
            <fieldset
              disabled={saving}
              className="mb-4 flex flex-wrap items-end gap-3"
            >
              <div className="w-[120px] space-y-1.5">
                <label
                  htmlFor="print-piece-width"
                  className="flex items-center gap-1 text-sm font-medium text-gray-700"
                >
                  Largura (mm)
                  <InfoHint title="Tamanho final">
                    <p>
                      O tamanho da peça pronta, depois do corte: 90 × 50 no
                      cartão de visita, 148 × 210 no panfleto A5.
                    </p>
                    <p>
                      Deixe em branco quando a peça é a folha inteira, como na
                      impressão A4 ou A3.
                    </p>
                  </InfoHint>
                </label>
                <Input
                  id="print-piece-width"
                  inputMode="decimal"
                  placeholder="Folha"
                  value={pieceW}
                  onChange={(event) => setPieceW(event.target.value)}
                />
              </div>
              <div className="w-[120px] space-y-1.5">
                <label
                  htmlFor="print-piece-height"
                  className="text-sm font-medium text-gray-700"
                >
                  Altura (mm)
                </label>
                <Input
                  id="print-piece-height"
                  inputMode="decimal"
                  placeholder="Folha"
                  value={pieceH}
                  onChange={(event) => setPieceH(event.target.value)}
                />
              </div>
              {sizeChanged && (
                <Button
                  type="button"
                  variant="neutralOutline"
                  onClick={saveSize}
                >
                  Salvar tamanho
                </Button>
              )}
              <p className="basis-full text-sm text-gray">
                {savedW === null
                  ? 'Tamanho final da peça. Em branco, a peça é a folha inteira.'
                  : 'Tamanho final da peça, depois do corte.'}
              </p>
            </fieldset>
          )}
          {needsPrinter ? (
            <fieldset
              disabled={saving}
              className="space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-4"
            >
              <p className="text-sm font-medium text-gray-800">
                Em qual impressora este produto é impresso?
              </p>
              {printerOptions && printerOptions.length === 0 ? (
                <p className="text-sm text-gray">
                  Nenhuma máquina está configurada como impressora digital.
                  Configure na seção Impressão da máquina, em{' '}
                  <Link
                    href="/configuracoes/empresa-e-sistema/patrimonios"
                    target="_blank"
                    className="font-medium text-brand-700 hover:underline"
                  >
                    Patrimônios
                  </Link>
                  , e volte aqui.
                </p>
              ) : (
                <div className="flex flex-wrap items-end gap-3">
                  <div className="min-w-[240px] flex-1">
                    <SelectBasic
                      name="print-product-printer"
                      label="Impressora"
                      placeholder="Escolha a impressora"
                      options={(printerOptions || []).map((item) => ({
                        value: item.resourceId,
                        label: item.name,
                      }))}
                      value={printerPick}
                      onChange={(value) => setPrinterPick(String(value))}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="neutralOutline"
                    LeftIcon={IconPlus}
                    disabled={!printerPick}
                    onClick={startPrint}
                  >
                    Acrescentar impressão
                  </Button>
                </div>
              )}
              <p className="text-sm text-gray">
                A etapa de impressão entra na composição com os prints. Os
                papéis você acrescenta nela, em Acrescentar › Material.
              </p>
            </fieldset>
          ) : (
            <fieldset disabled={saving} className="space-y-3">
              {papers.length === 0 ? (
                <p className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray">
                  Marque os papéis deste produto no cadastro dele, em Papéis e
                  cores, ou acrescente na etapa de impressão, em Acrescentar ›
                  Material. A tabela aparece aqui.
                </p>
              ) : (
                // A mesma tabela do cadastro do produto (Maicol, 20/12/2026:
                // "manter o que construímos aqui e agregar os recursos do
                // PRO"): papel, preço por cor, o lápis da quantidade e, com a
                // composição, o custo e o sugerido embaixo de cada preço
                <ProductVariations
                  productId={productId}
                  unitKind="UNITY"
                  printGrid
                  tableOnly
                />
              )}
            </fieldset>
          )}
        </PermissionGate>
      </CardContent>
      <PriceTableDialog
        open={tableOpen}
        onOpenChange={setTableOpen}
        productId={productId}
        productName={assembly?.name || ''}
        basePriceCents={assembly?.unitPrice || 0}
        onSaved={onChanged}
      />
    </Card>
  )
}
