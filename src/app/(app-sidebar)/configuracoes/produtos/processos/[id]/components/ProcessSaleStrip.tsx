'use client'

// O processo e a venda (Maicol, 29/12/2026): complemento e processo são a
// mesma coisa. Aqui, na ficha do processo do PRO, fica também o lado da
// venda: se o pedido oferece este processo, por quanto ele vende, as tabelas
// e a aprovação da composição. O processo que só entra na composição dos
// produtos pode passar a ser oferecido, sem cadastrar outro com o mesmo nome.

import { useState } from 'react'

// UI
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

// Components
import { PermissionGate } from '@/components/common/PermissionGate'
import {
  convertRawToUnitCost,
  convertUnitCostToRaw,
} from '@/components/common/form/global-inputs/products/UnitCostInput'
import { PriceTableDialog } from '../../../components/PriceTableDialog'
import { ComplementFormatPriceDialog } from '../../../components/ComplementFormatPriceDialog'
import {
  COMPLEMENT_VALUES,
  ComplementFormDialog,
  NO_STAGE,
  formOf,
  priceText,
  toCents,
  unitShort,
  useStageOptions,
  type ComplementForm,
} from '../../../components/ComplementFormDialog'

// Actions / Hooks
import { getDataOld } from '@/actions/_cruds'
import {
  createComplement,
  getAllComplements,
  updateComplement,
} from '@/actions/product-complements'
import { offerProcess, type ProcessComplement } from '@/actions/processes'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { FEATURES } from '@/consts/features'

// Third-party
import { toast } from 'sonner'
import { useQuery, useQueryClient } from '@tanstack/react-query'

const EDIT = ['product_settings:composition:edit']

type GroupsBySector = {
  sectorId: string
  groups: { id: string; name: string }[]
}

interface Props {
  processId: string
  processName: string
  // O nome do setor do processo e de onde vêm as medidas dele
  sector: string
  followsItem: boolean
  complement: ProcessComplement | null
  onChanged: () => void
  onClosedPrice: () => void
  onToggleApproval: () => void
}

export function ProcessSaleStrip({
  processId,
  processName,
  sector,
  followsItem,
  complement,
  onChanged,
  onClosedPrice,
  onToggleApproval,
}: Props) {
  const queryClient = useQueryClient()
  const stageOptions = useStageOptions()
  const { hasFeature } = usePlanFeatures()
  const hasPapers = hasFeature(FEATURES.PRODUCTS.PAPER_REGISTER)
  const { data: all = [] } = useQuery({
    queryKey: ['complements'],
    queryFn: () => getAllComplements(),
  })
  const { data: groups = [] } = useQuery({
    queryKey: ['product-groups-by-sector'],
    queryFn: async (): Promise<GroupsBySector[]> =>
      (
        await getDataOld({
          route: 'productGroupTotalsRouteBySector',
          perPage: '999999',
        })
      )?.data ?? [],
    enabled: !complement,
  })
  const sale = complement
    ? all.find((item) => item.id === complement.productId)
    : undefined

  const [form, setForm] = useState<ComplementForm | null>(null)
  const [saving, setSaving] = useState(false)
  const [tableOpen, setTableOpen] = useState(false)
  const [formatOpen, setFormatOpen] = useState(false)

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['product-complements'] })
    queryClient.invalidateQueries({ queryKey: ['complements'] })
    onChanged()
  }

  const openOffer = () =>
    setForm({
      name: processName,
      stage:
        stageOptions.find((option) => option.label === sector)?.value ??
        NO_STAGE,
      unitKind: 'UNITY',
      price: '',
      followsItem,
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
    const home =
      groups.find(
        (group) => group.sectorId === stageSectorId && group.groups.length,
      ) ?? groups.find((group) => group.groups.length)
    const sectorId = stageSectorId ?? sale?.sectorId ?? home?.sectorId
    if (!sectorId || (!sale && !home)) {
      toast.error(
        'Cadastre um grupo de produtos antes de oferecer o processo no pedido. Fica em Cadastros › Produtos, no botão Grupos de produtos.',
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
    if (sale) {
      const res = await updateComplement({ id: sale.id, values })
      setSaving(false)
      if (!res.success) {
        toast.error(res.message || 'Não foi possível gravar o preço.')
        return
      }
      toast.success('Preço de venda atualizado')
      setForm(null)
      refresh()
      return
    }
    const created = await createComplement({
      values,
      categoryId: home?.groups[0]?.id ?? '',
    })
    const productId = created.success
      ? (created.data as { id?: string } | undefined)?.id
      : undefined
    if (!productId) {
      setSaving(false)
      toast.error(
        created.message || 'Não foi possível oferecer o processo no pedido.',
      )
      return
    }
    const linked = await offerProcess({ processId, productId })
    setSaving(false)
    if (!linked.success) {
      toast.error(
        linked.message || 'Não foi possível oferecer o processo no pedido.',
      )
      return
    }
    toast.success('O processo passou a ser oferecido no pedido')
    setForm(null)
    refresh()
  }

  const dialog = (
    <ComplementFormDialog
      form={form}
      setForm={setForm}
      saving={saving}
      onSave={saveForm}
      stageOptions={stageOptions}
      // O nome é o do processo: muda na ficha dele
      saleOnly
      title={sale ? 'Preço de venda' : 'Oferecer no pedido'}
      description={
        sale
          ? 'O preço pelo qual o processo entra no pedido.'
          : 'O processo passa a poder ser escolhido nos produtos e acrescentado ao item no pedido.'
      }
      saveLabel={sale ? 'Salvar' : 'Oferecer no pedido'}
    />
  )

  if (!complement) {
    return (
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-gray-200 bg-gray-25 px-3 py-2">
        <Badge variant="neutralLight">Só na composição</Badge>
        <p className="min-w-0 flex-1 text-sm text-gray-700">
          Este processo entra nos produtos pela composição deles. O pedido não
          oferece para acrescentar ao item.
        </p>
        <PermissionGate permissions={EDIT}>
          <Button size="sm" type="button" variant="outline" onClick={openOffer}>
            Oferecer no pedido
          </Button>
        </PermissionGate>
        {dialog}
      </div>
    )
  }

  return (
    <div className="space-y-2 rounded-lg border border-blue-200 bg-blue-25 px-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="blueLight">Oferecido no pedido</Badge>
        <p className="min-w-[240px] flex-1 text-sm text-gray-700">
          {complement.closedPrice
            ? `Vende pelo valor por faixa de "${complement.closedPrice.fieldName}".`
            : complement.approved
              ? 'Vende pela composição deste processo.'
              : 'Vende pelo preço de venda, até a composição ser aprovada.'}
          {sale && !complement.approved && !complement.closedPrice && (
            <PermissionGate permissions={COMPLEMENT_VALUES}>
              <span className="text-gray-900">
                {' '}
                {priceText(sale)}
                {sale.hasTiers ? ', tabelado por quantidade' : ''}
                {sale.hasFormatPrices ? ', tabelado por tamanho' : ''}.
              </span>
            </PermissionGate>
          )}
          {sale
            ? sale.usedIn === 0
              ? ' Nenhum produto oferece ainda.'
              : sale.usedIn === 1
                ? ' 1 produto oferece.'
                : ` ${sale.usedIn} produtos oferecem.`
            : ''}
        </p>
      </div>
      <PermissionGate permissions={EDIT}>
        <div className="flex flex-wrap gap-2">
          {sale && (
            <>
              <Button
                size="sm"
                type="button"
                variant="outline"
                onClick={() => setForm(formOf(sale))}
              >
                Preço de venda
              </Button>
              <Button
                size="sm"
                type="button"
                variant="outline"
                onClick={() => setTableOpen(true)}
              >
                Preço por quantidade
              </Button>
              {hasPapers && (sale.inPrintProduct || sale.hasFormatPrices) && (
                <Button
                  size="sm"
                  type="button"
                  variant="outline"
                  onClick={() => setFormatOpen(true)}
                >
                  Preço por tamanho
                </Button>
              )}
            </>
          )}
          <Button
            size="sm"
            type="button"
            variant="outline"
            onClick={onClosedPrice}
          >
            Valor por faixa
          </Button>
          <Button
            size="sm"
            type="button"
            variant="outline"
            onClick={onToggleApproval}
          >
            {complement.approved
              ? 'Voltar ao preço de venda'
              : 'Aprovar a composição para a venda'}
          </Button>
        </div>
      </PermissionGate>
      {dialog}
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
          unit={unitShort(sale.unitKind)}
        />
      )}
    </div>
  )
}
