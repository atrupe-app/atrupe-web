'use client'

// O quadro "Editar precificação" dentro de Dados de venda do produto (Maicol,
// 31/12/2026). Quem grava é o Salvar da página, no valor de venda do cadastro: digitar um preço tira o
// produto do "acompanha a composição", como no campo de valor.

import { useMemo } from 'react'

// Components
import {
  EditPriceModal,
  type PriceEditHandle,
} from '@/app/(app-sidebar)/precificacao/components/EditPriceModal'

// Types
import type { PricingItem } from '@/app/(app-sidebar)/precificacao/types'

// Actions
import { updateAssembly } from '@/actions/assembly'

interface Props {
  productId: string
  name: string
  unit: string
  // Por unidade comercial, em centavos
  cost: number
  price: number | null
  onSaved: () => void
  // O preço mudado no quadro, para o Salvar da página gravar
  onPriceHandle: (handle: PriceEditHandle | null) => void
}

export function ProductPriceBoard({
  productId,
  name,
  unit,
  cost,
  price,
  onSaved,
  onPriceHandle,
}: Props) {
  // O quadro volta ao que está gravado quando o item muda: por isso o memo
  const item = useMemo<PricingItem>(
    () => ({
      id: productId,
      name,
      code: null,
      sector: null,
      unit,
      cost,
      costUpdatedAt: null,
      rule: 'FIXED',
      price,
      margin: null,
      status: 'PENDING',
    }),
    [productId, name, unit, cost, price],
  )

  return (
    <EditPriceModal
      inline
      bare
      open
      group="products"
      item={item}
      onOpenChange={onSaved}
      onInlineHandle={onPriceHandle}
      onSave={async ({ price: unitPrice }) => {
        const res = await updateAssembly({ productId, values: { unitPrice } })
        return { success: res.success, message: res.message || '' }
      }}
    />
  )
}
