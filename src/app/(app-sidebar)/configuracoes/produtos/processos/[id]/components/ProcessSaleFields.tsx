'use client'

// O lado da venda na ficha do processo do PRO (Maicol, 30/12/2026). O básico
// de todo processo é nome, preço e forma de cobrar, como no LITE; aqui ficam
// a forma de cobrar, o preço e a escolha de como o preço de venda se forma:
// pelo preço tabelado, ou pela composição do processo. São duas coisas
// separadas: a composição dá o custo sempre; o preço é escolha à parte.
// Substitui a faixa "Oferecer no pedido" e os botões de aprovar de 29/12.

import { useEffect, useMemo, useState } from 'react'

// UI
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

// Components
import { InfoHint } from '@/components/common/InfoHint'
import { SelectBasic } from '@/components/common/form/FormSelect'
import { typeBrl } from '@/components/common/BrlInput'
import { convertRawToUnitCost } from '@/components/common/form/global-inputs/products/UnitCostInput'
import {
  EditPriceModal,
  type PriceEditHandle,
} from '@/app/(app-sidebar)/precificacao/components/EditPriceModal'
import type { PricingItem } from '@/app/(app-sidebar)/precificacao/types'
import { PriceTableDialog } from '../../../components/PriceTableDialog'
import { ComplementFormatPriceDialog } from '../../../components/ComplementFormatPriceDialog'
import {
  PERIMETER,
  UNITS,
  chargeOf,
  chargeValues,
  toCents,
  unitShort,
} from '../../../components/ComplementFormDialog'

// Actions / Hooks
import {
  createProcessSale,
  getAllComplements,
  updateComplement,
} from '@/actions/product-complements'
import type { ProcessComplement } from '@/actions/processes'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { usePermissions } from '@/hooks/usePermissions'
import { FEATURES } from '@/consts/features'

// Third-party
import { formatCurrencyToBrl } from '@/lib/utils'
import { toast } from 'sonner'
import { useQuery, useQueryClient } from '@tanstack/react-query'

// Icons
import { IconDimensions, IconStairs, IconTable } from '@tabler/icons-react'

const EDIT = 'product_settings:composition:edit'
const VALUES = 'values:values:view'

const TABLED = 'TABLED'
const COMPOSITION = 'COMPOSITION'

const priceText = (cents: number | null) =>
  cents === null ? '' : (cents / 100).toFixed(2).replace('.', ',')

interface Props {
  processId: string
  processName: string
  // O nome do setor do processo e se ele usa a medida do item
  sector: string
  followsItem: boolean
  complement: ProcessComplement | null
  // O que a composição dá, na medida mostrada: em centavos
  composed: boolean
  cost: number
  suggested: number
  unitMeasure: boolean
  onChanged: () => void
  onClosedPrice: () => void
  // Escolher como o preço se forma: pela composição ou pelo preço tabelado
  onPriceMode: (byComposition: boolean) => void
  // Na página, o preço mudado no quadro é gravado pelo Salvar dela
  onPriceHandle?: (handle: PriceEditHandle | null) => void
}

export function ProcessSaleFields({
  processId,
  processName,
  sector,
  followsItem,
  complement,
  composed,
  cost,
  suggested,
  unitMeasure,
  onChanged,
  onClosedPrice,
  onPriceMode,
  onPriceHandle,
}: Props) {
  const queryClient = useQueryClient()
  const { hasFeature } = usePlanFeatures()
  const { hasAnyPermission } = usePermissions()
  const canEdit = hasAnyPermission([EDIT])
  const canSeeValues = hasAnyPermission([VALUES])
  const hasPapers = hasFeature(FEATURES.PRODUCTS.PAPER_REGISTER)
  const { data: all = [], isLoading } = useQuery({
    queryKey: ['complements'],
    queryFn: () => getAllComplements(),
  })
  const sale = complement
    ? all.find((item) => item.id === complement.productId)
    : undefined

  const [unitKind, setUnitKind] = useState('UNITY')
  const [price, setPrice] = useState('')
  const [saving, setSaving] = useState(false)
  const [tableOpen, setTableOpen] = useState(false)
  const [formatOpen, setFormatOpen] = useState(false)

  // O que está gravado volta para os campos quando a ficha recarrega
  useEffect(() => {
    if (!sale) return
    setUnitKind(chargeOf(sale))
    setPrice(priceText(sale.unitPrice))
  }, [sale?.id, sale?.unitKind, sale?.lengthBy, sale?.unitPrice]) // eslint-disable-line react-hooks/exhaustive-deps

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['product-complements'] })
    queryClient.invalidateQueries({ queryKey: ['complements'] })
    onChanged()
  }

  // Grava a forma de cobrar e o preço. O processo que ainda não tem preço
  // ganha o cadastro de venda no primeiro preço informado
  const persist = async (
    nextUnit: string,
    nextPrice: string,
    // O quadro de precificação dá o próprio aviso
    quiet = false,
  ) => {
    const cents = toCents(nextPrice)
    if (cents === null) {
      if (sale) setPrice(priceText(sale.unitPrice))
      return false
    }
    if (
      sale &&
      chargeOf(sale) === nextUnit &&
      (sale.unitPrice ?? -1) === cents
    ) {
      return true
    }
    // Aqui a origem das medidas é a da ficha do processo: o perímetro não
    // a muda
    const charge = chargeValues(nextUnit, cents, followsItem)
    setSaving(true)
    const res = sale
      ? await updateComplement({
          id: sale.id,
          values: {
            name: processName,
            sectorId: sale.sectorId,
            stageSectorId: sale.stageSectorId,
            unitKind: charge.unitKind,
            rawUnitCost: charge.rawUnitCost,
            followsItem: sale.followsItem,
            lengthBy: charge.lengthBy,
          },
        })
      : await createProcessSale({
          processId,
          name: processName,
          sector,
          unitKind: charge.unitKind,
          rawUnitCost: charge.rawUnitCost,
          followsItem,
          lengthBy: charge.lengthBy,
        })
    setSaving(false)
    if (!res.success) {
      toast.error(res.message || 'Não foi possível gravar o preço.')
      return false
    }
    if (!quiet) toast.success('Preço gravado')
    refresh()
    return true
  }

  const missing = !isLoading && !sale
  // O sugerido por unidade de cobrança, na peça de 1 × 1 m: por m², por metro
  // e por unidade é o próprio valor; o contorno dela tem 4 m
  const perUnit = ['AREA', 'LENGTH', 'UNITY'].includes(unitKind)
    ? 1
    : unitKind === PERIMETER
      ? 4
      : null
  const suggestion =
    composed && unitMeasure && perUnit && suggested > cost
      ? Math.round(suggested / perUnit)
      : null

  // Vender pela composição não depende do preço tabelado: o cadastro de venda
  // nasce aqui, com o sugerido guardado como preço de tabela
  const pickMode = async (next: boolean) => {
    if (!sale && !(await persist(unitKind, priceText(suggestion ?? 0)))) return
    onPriceMode(next)
  }
  const byComposition = !!complement?.approved
  // O quadro de precificação (Maicol, 31/12/2026), a partir do PRO: com a
  // composição montada e o preço tabelado, do custo e da margem sai o preço
  const unitCost = perUnit ? Math.round(cost / perUnit) : 0
  const showBoard =
    hasFeature(FEATURES.COSTS.PRICING_CENTER) &&
    canSeeValues &&
    canEdit &&
    !isLoading &&
    composed &&
    unitMeasure &&
    unitCost > 0 &&
    !byComposition
  const unitLabel = unitShort(unitKind)
  const salePrice = sale?.unitPrice ?? null
  const boardItem = useMemo<PricingItem>(
    () => ({
      id: processId,
      name: processName,
      code: null,
      sector,
      unit: unitLabel,
      cost: unitCost,
      costUpdatedAt: null,
      rule: 'FIXED',
      price: salePrice,
      margin: null,
      status: 'PENDING',
    }),
    [processId, processName, sector, unitLabel, unitCost, salePrice],
  )
  const showFormat =
    hasPapers && !!sale && (sale.inPrintProduct || sale.hasFormatPrices)

  return (
    <div className="space-y-3">
      <fieldset
        disabled={!canEdit || saving}
        className="grid grid-cols-1 items-start gap-4 sm:grid-cols-3"
      >
        <SelectBasic
          name="process-unit"
          label="Como cobra"
          className="w-full"
          options={UNITS.map(({ value, label }) => ({ value, label }))}
          value={unitKind}
          onChange={(value) => {
            const next = String(value)
            setUnitKind(next)
            persist(next, price)
          }}
        />
        {canSeeValues && (
          <div className="flex flex-col">
            <Label htmlFor="process-price" className="mb-2" requiredMark>
              {`Preço por ${unitShort(unitKind)}`}
            </Label>
            <Input
              id="process-price"
              inputMode="numeric"
              placeholder="0,00"
              startAdornment={<span className="text-sm">R$</span>}
              value={price}
              onChange={(event) => setPrice(typeBrl(event.target.value))}
              onBlur={() => persist(unitKind, price)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') event.currentTarget.blur()
              }}
            />
          </div>
        )}
        <SelectBasic
          name="process-price-mode"
          label="Preço de venda"
          className="w-full"
          labelSuffix={
            <InfoHint title="Preço de venda">
              <p>
                Escolha Preço tabelado para vender pelo preço e pelas tabelas
                deste processo.
              </p>
              <p>
                Escolha Pela composição para o preço sair do que o processo usa.
                Antes, monte a composição logo acima.
              </p>
            </InfoHint>
          }
          disabled={!sale && !composed}
          options={[
            { value: TABLED, label: 'Preço tabelado' },
            { value: COMPOSITION, label: 'Pela composição' },
          ]}
          value={byComposition ? COMPOSITION : TABLED}
          onChange={(value) => {
            const next = String(value) === COMPOSITION
            if (next !== byComposition) pickMode(next)
          }}
        />
      </fieldset>
      {/* Uma linha só, na largura toda: embaixo do campo, os textos
          empurravam as linhas de baixo (Maicol, 31/12/2026) */}
      {unitKind === PERIMETER && !followsItem ? (
        <p className="text-sm text-warning-700">
          O perímetro só vale com a medida do item. Com a medida informada na
          venda, o vendedor digita os metros.
        </p>
      ) : canSeeValues && suggestion !== null && !byComposition ? (
        <p className="text-sm text-gray">
          Custo {formatCurrencyToBrl(Math.round(cost / perUnit!))} · sugerido{' '}
          {formatCurrencyToBrl(suggestion)}
          {unitKind === 'UNITY' ? ' (peça de 1 × 1 m) ' : ' '}
          {canEdit && sale?.unitPrice !== suggestion && (
            <button
              type="button"
              className="font-semibold text-brand-600 underline underline-offset-2"
              onClick={() => {
                setPrice(priceText(suggestion))
                persist(unitKind, priceText(suggestion))
              }}
            >
              Usar
            </button>
          )}
        </p>
      ) : canSeeValues && missing && !composed ? (
        <p className="text-sm text-gray">
          Monte a composição acima e depois informe o preço.
        </p>
      ) : null}
      {showBoard && (
        <EditPriceModal
          inline
          bare
          open
          group="products"
          item={boardItem}
          onOpenChange={() => undefined}
          onInlineHandle={onPriceHandle}
          onSave={async ({ price: cents }) => ({
            success: await persist(unitKind, priceText(cents), true),
            message: 'Não foi possível gravar o preço.',
          })}
        />
      )}
      {sale && canEdit && canSeeValues && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-gray-500">Tabelas</span>
          <Button
            type="button"
            size="sm"
            variant="neutralGhost"
            LeftIcon={IconTable}
            onClick={() => setTableOpen(true)}
          >
            {sale.hasTiers ? 'Por quantidade · em uso' : 'Por quantidade'}
          </Button>
          {showFormat && (
            <Button
              type="button"
              size="sm"
              variant="neutralGhost"
              LeftIcon={IconDimensions}
              onClick={() => setFormatOpen(true)}
            >
              {sale.hasFormatPrices
                ? 'Por tamanho da folha · em uso'
                : 'Por tamanho da folha'}
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant="neutralGhost"
            LeftIcon={IconStairs}
            onClick={onClosedPrice}
          >
            {complement?.closedPrice
              ? `Valor por faixa · ${complement.closedPrice.fieldName}`
              : 'Valor por faixa'}
          </Button>
        </div>
      )}
      {sale && tableOpen && (
        <PriceTableDialog
          open
          onOpenChange={(open) => {
            if (!open) {
              setTableOpen(false)
              refresh()
            }
          }}
          productId={sale.id}
          productName={sale.name}
          basePriceCents={
            sale.unitPrice === null
              ? 0
              : convertRawToUnitCost('UNITY', sale.unitPrice)
          }
        />
      )}
      {sale && formatOpen && (
        <ComplementFormatPriceDialog
          open
          onOpenChange={(open) => {
            if (!open) {
              setFormatOpen(false)
              refresh()
            }
          }}
          complementId={sale.id}
          complementName={sale.name}
          basePriceCents={sale.unitPrice}
          unit={unitShort(chargeOf(sale))}
        />
      )}
    </div>
  )
}
