'use client'

// O bloco do produto terceirizado (T-5, 24/10/2026): comprado de fornecedor
// e revendido. Fornecedor obrigatório (um ou mais, de Cadastros ›
// Fornecedores) e o custo do fornecedor por unidade de venda; o preço de
// venda continua o campo de sempre, com a sugestão pelo acréscimo sobre o
// custo. Cada venda aprovada gera a conta a pagar ao fornecedor. Desde
// 18/11/2026 o bloco abre pela estrutura Terceirizado (EP-1), sem a chave.

import { InfoHint } from '@/components/common/InfoHint'
import { useEffect, useRef } from 'react'
import { useFormContext } from 'react-hook-form'
import { useQuery } from '@tanstack/react-query'

import { Button } from '@/components/ui/button'
import { FormBrlInput } from '@/components/common/form/FormBrlInput'
import { SupplierSelector } from '@/components/common/form/global-inputs/SupplierAsyncSelect'
import { convertUnitCostToRaw } from '@/components/common/form/global-inputs/products/UnitCostInput'

import { getSalesSettings } from '@/actions/sales-settings'
import { outsourcedPriceFromCost } from '@/lib/quotation'
import { formatCurrencyToBrl } from '@/lib/utils'
import type { NewProductsFormType } from './schema'

const UNIT_NAME: Record<string, string> = {
  AREA: 'm²',
  LENGTH: 'metro',
  CAPACITY: 'litro',
  WEIGHT: 'kg',
  DISTANCE: 'km',
  DURATION: 'hora',
}

type Picked = { value: string; label?: string }[] | null | undefined

const idsOf = (list: { id?: string; value?: string }[]) =>
  list.map((item) => item.id ?? item.value).join(',')

export function OutsourcedProductFields() {
  const form = useFormContext<NewProductsFormType>()
  const { watch, setValue } = form
  const suppliers = watch('suppliers') || []
  const cost = watch('outsourcedCost') || 0
  const unitKind = watch('items.0.unitKind') || 'UNITY'
  const picked = (watch('supplierPick') as Picked) || []

  // Os fornecedores ficam dentro da caixa, como o cliente no orçamento
  // (Maicol, 21/12/2026). A caixa trabalha com opções e o produto guarda
  // { id, name }: um acompanha o outro
  const savedIds = idsOf(suppliers)
  const pickedIds = idsOf(picked)
  // Mudou o produto (carregado, trocado por fora): ele enche a caixa. Mudou
  // só a caixa: ela vai para o produto
  const last = useRef<{ saved: string | null; picked: string | null }>({
    saved: null,
    picked: null,
  })
  useEffect(() => {
    const savedChanged = savedIds !== last.current.saved
    const pickedChanged = pickedIds !== last.current.picked
    last.current = { saved: savedIds, picked: pickedIds }
    if (savedIds === pickedIds) return
    if (savedChanged || !pickedChanged) {
      setValue(
        'supplierPick',
        suppliers.map((supplier) => ({
          value: supplier.id,
          label: supplier.name,
        })),
      )
      return
    }
    setValue(
      'suppliers',
      picked.map((option) => ({ id: option.value, name: option.label || '' })),
      { shouldDirty: true },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedIds, pickedIds])

  // O acréscimo da empresa, para sugerir o preço (quem não configura
  // vendas não vê a sugestão)
  const { data: settings } = useQuery({
    queryKey: ['sales-settings'],
    queryFn: () => getSalesSettings(),
    staleTime: Infinity,
  })
  const markup = settings?.success ? settings.data.outsourcedMarkup : null
  const suggested =
    markup !== null && cost > 0 ? outsourcedPriceFromCost(cost, markup) : null

  const useSuggested = () => {
    if (suggested === null) return
    setValue('items.0.unitCost', convertUnitCostToRaw(unitKind, suggested), {
      shouldDirty: true,
    })
  }

  const unit = UNIT_NAME[unitKind] || 'unidade'

  return (
    <div className="w-full space-y-4 rounded-xl border border-gray-200 bg-white p-4">
      <div className="flex items-center gap-1.5">
        <h4 className="type-card-title">Fornecedor e custo</h4>
        <InfoHint title="Produto terceirizado">
          <p>
            É o produto que a empresa compra pronto de um fornecedor e revende.
          </p>
          <p>
            Ao aprovar a venda, o sistema gera a conta a pagar ao fornecedor com
            o custo informado aqui. O cliente não vê que o produto é
            terceirizado.
          </p>
          <p>
            O preço de venda pode vir do custo mais o acréscimo padrão da
            empresa (Configurações › Vendas).
          </p>
        </InfoHint>
      </div>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-4">
          <SupplierSelector
            name="supplierPick"
            label="Fornecedor"
            requiredMark
            isMulti
            width="flex-[1_0_280px]"
          />
          <FormBrlInput<NewProductsFormType>
            name="outsourcedCost"
            label={`Custo do fornecedor por ${unit}`}
            requiredMark
            startAdornment={<>R$</>}
            width="flex-[1_0_200px]"
          />
        </div>
        {!suppliers.length && (
          <p className="text-xs text-error">
            Escolha pelo menos um fornecedor.
          </p>
        )}
        {suggested !== null ? (
          <p className="text-xs text-gray">
            Preço de venda sugerido pelo acréscimo de {markup} % sobre o custo:{' '}
            {formatCurrencyToBrl(suggested)} por {unit}.{' '}
            <Button
              type="button"
              size="sm"
              variant="link"
              className="h-auto p-0 text-xs"
              onClick={useSuggested}
            >
              usar o sugerido
            </Button>
          </p>
        ) : null}
      </div>
    </div>
  )
}
