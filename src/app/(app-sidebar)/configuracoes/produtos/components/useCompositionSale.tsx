'use client'

// O preço do produto composto na janela do cadastro (Maicol, 02/01/2027). A
// unidade comercial e o preço já ficavam aqui, mas trocar para "pela
// composição" só era possível na outra aba, e o Salvar da janela gravava o
// preço antigo por cima. Agora a escolha fica junto do preço, e o que muda na
// composição chega a este formulário.

// React
import { useEffect, useRef, useState, type ReactNode } from 'react'

// Components
import { SuggestedIsCost } from '../[id]/composicao/components/SuggestedIsCost'
import {
  convertRawToUnitCost,
  convertUnitCostToRaw,
} from '@/components/common/form/global-inputs/products/UnitCostInput'

// Types
import type { UseFormReturn } from 'react-hook-form'
import type { NewProductsFormType } from './schema'

// Actions
import { adoptSuggestedPrice, getAssembly } from '@/actions/assembly'

// Hooks / Utils
import { usePermissions } from '@/hooks/usePermissions'
import { rawMeasureOf } from './productBody'
import { suggestedCoversCost, unitSymbol } from '../[id]/composicao/assembly'
import { formatCurrencyToBrl } from '@/lib/utils'

// Third-party
import { useQuery } from '@tanstack/react-query'

export function useCompositionSale({
  form,
  product,
  productId,
  enabled,
}: {
  form: UseFormReturn<NewProductsFormType>
  // O cadastro lido: quando ele chega, o formulário é preenchido de novo
  product: unknown
  productId: string
  enabled: boolean
}) {
  const { hasPermission } = usePermissions()
  const allowed =
    hasPermission('product_settings:composition:edit') &&
    hasPermission('values:values:view')
  // A escolha feita nesta janela, presa ao produto em que foi feita: nula,
  // vale o que o produto tem gravado. Antes ficava de um produto para o
  // outro, e o preço do seguinte era trocado sem aparecer na tela
  const [choice, setChoice] = useState<{ id: string; value: boolean } | null>(
    null,
  )
  // O preço tabelado que estava no campo antes de escolher "Pela composição"
  const tabled = useRef<{
    id: string
    unitCost: number
    salePrice: number
  } | null>(null)
  useEffect(() => {
    if (enabled) return
    setChoice(null)
    tabled.current = null
  }, [enabled])
  const picked = enabled && choice?.id === productId ? choice.value : null

  // A mesma leitura do editor: quando ele grava, esta também se atualiza
  const { data } = useQuery({
    enabled,
    queryKey: ['assembly', productId, 'sale'],
    queryFn: () => getAssembly({ productId }),
  })
  const sale = enabled ? data?.data : undefined
  const available =
    !!sale &&
    !!sale.canFollowComposition &&
    sale.blocks.length > 0 &&
    sale.cost > 0
  const follows = available && !!sale?.priceFromComposition
  const pays = !!sale && suggestedCoversCost(sale.suggestedPrice, sale.cost)
  const unitKind = form.watch('items.0.unitKind')
  const sameUnit = unitKind === sale?.unitKind
  const calculated =
    (follows ? sale?.unitPrice : null) ?? sale?.suggestedUnitPrice ?? null

  const byComposition = picked ?? follows
  const active = available && byComposition

  // O preço no formulário: o valor por unidade, o total na medida padrão e o
  // que o campo mostra
  const write = (unitCost: number, salePrice: number) => {
    const item = form.getValues('items.0')
    if (!item) return
    const same = (a: number, b: number) => Math.abs(a - b) <= Math.abs(b) * 1e-9
    if (
      same(Number(item.unitCost) || 0, unitCost) &&
      same(Number(item.salePrice) || 0, salePrice)
    ) {
      return
    }
    form.setValue('items.0.unitCost', unitCost, { shouldDirty: true })
    form.setValue('items.0.salePrice', salePrice, { shouldDirty: true })
    // O campo só acompanha sozinho o valor acima de zero
    form.setValue(
      'items.0.visualUnitCost' as never,
      convertRawToUnitCost(String(item.unitKind), unitCost) as never,
    )
  }
  const setPrice = (cents: number | null) => {
    const item = form.getValues('items.0')
    if (!item || cents === null) return
    const raw = convertUnitCostToRaw(String(item.unitKind), cents)
    write(raw, raw * rawMeasureOf(item))
  }

  // O que mudou na composição enquanto a janela está aberta (usar o sugerido,
  // salvar outra medida padrão) entra no formulário, para o Salvar não
  // desfazer
  const seen = useRef<{ id: string; follows: boolean; size: string } | null>(
    null,
  )
  useEffect(() => {
    if (!sale || !product) {
      seen.current = null
      return
    }
    const now = {
      id: productId,
      follows,
      size: `${sale.measure.width}x${sale.measure.height}`,
    }
    const before = seen.current?.id === productId ? seen.current : null
    seen.current = now
    if (!before) return
    if (before.size !== now.size && sale.unitKind === 'AREA' && sameUnit) {
      form.setValue('items.0.width', Math.round(sale.measure.width * 1000))
      form.setValue('items.0.height', Math.round(sale.measure.height * 1000))
    }
    // A forma de venda mudou no produto: passa a valer ela, e não a escolha
    // que estava na janela
    if (before.follows !== now.follows) {
      const typed = picked === false
      setChoice(null)
      tabled.current = null
      // Deixou de acompanhar: volta o preço gravado, a não ser que a pessoa
      // já tenha digitado o dela
      if (!now.follows && !typed && sameUnit && (sale.unitPrice ?? 0) > 0) {
        setPrice(sale.unitPrice)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sale, product])

  // Pela composição, o campo mostra o preço que ela calcula. Só com a
  // composição deste produto lida e com custo: sem isso não há o que mostrar
  useEffect(() => {
    if (
      active &&
      sameUnit &&
      product &&
      calculated !== null &&
      calculated > 0
    ) {
      setPrice(calculated)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, sameUnit, calculated, product])

  // Trocar a forma de venda na janela. Voltar ao tabelado devolve o preço
  // que estava no campo
  const pick = (next: boolean) => {
    const item = form.getValues('items.0')
    if (next && !active && item) {
      tabled.current = {
        id: productId,
        unitCost: Number(item.unitCost) || 0,
        salePrice: Number(item.salePrice) || 0,
      }
    }
    if (!next && active && tabled.current?.id === productId) {
      write(tabled.current.unitCost, tabled.current.salePrice)
    }
    setChoice({ id: productId, value: next })
  }

  let note: ReactNode = null
  if (available && allowed && sale) {
    if (active && !sameUnit) {
      note = 'O preço nesta unidade é calculado pela composição ao salvar.'
    } else if (active && calculated !== null && calculated > 0) {
      note = (
        <>
          Preço de venda:{' '}
          <strong className="text-gray-900">
            {formatCurrencyToBrl(calculated)} por {unitSymbol[sale.unitKind]}
          </strong>
          , calculado pela composição.
        </>
      )
    } else if (!active && !pays) {
      note = <SuggestedIsCost />
    } else if (!active && sameUnit && sale.suggestedUnitPrice !== null) {
      note = (
        <>
          Sugerido pela composição:{' '}
          <strong className="text-gray-900">
            {formatCurrencyToBrl(sale.suggestedUnitPrice)} por{' '}
            {unitSymbol[sale.unitKind]}
          </strong>
        </>
      )
    }
  }

  return {
    available,
    byComposition: active,
    canPick: allowed && (pays || active),
    pick,
    note,
    // O produto que já acompanha a composição não manda o preço ao salvar
    keepsPrice: (kind?: string | null) =>
      active && follows && kind === sale?.unitKind,
    body:
      available && follows && !byComposition
        ? { priceFromComposition: false }
        : {},
    // Depois de salvo o cadastro, o servidor calcula e passa a acompanhar
    afterSave: async (kind?: string | null): Promise<string | null> => {
      if (!active || !allowed) return null
      if (follows && kind === sale?.unitKind) return null
      const res = await adoptSuggestedPrice({ productId })
      return res.success ? null : res.message
    },
  }
}
