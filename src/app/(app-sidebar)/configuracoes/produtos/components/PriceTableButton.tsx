'use client'

// O botão "Tabelar por quantidade" do cadastro do produto (Maicol,
// 15/12/2026): fica ao lado do preço e só aparece depois que o produto
// existe. Quem não precisa de preço por quantidade nunca clica; quem já
// tabelou vê um resumo discreto, com o Editar.

import { useState } from 'react'

// UI
import { Button } from '@/components/ui/button'
import { PermissionGate } from '@/components/common/PermissionGate'

// Components
import { PRICE_TABLE_QUERY_KEY, PriceTableDialog } from './PriceTableDialog'

// Actions
import { getPriceTable } from '@/actions/product-variations'

// Third-party
import { useQuery } from '@tanstack/react-query'

// Icons
import { IconTable } from '@tabler/icons-react'

interface Props {
  productId: string
  productName: string
  basePriceCents: number
  minQuantity: number | null
  onSaved?: (minQuantity: number | null) => void
  // Abre a tabela ao montar
  defaultOpen?: boolean
}

export function PriceTableButton(props: Props) {
  // O produto novo salvo pelo botão Tabelar valores já abre na tabela
  const [open, setOpen] = useState(!!props.defaultOpen)
  const { data: res } = useQuery({
    queryKey: [PRICE_TABLE_QUERY_KEY, props.productId],
    queryFn: () => getPriceTable({ productId: props.productId }),
  })
  const rows = res?.success && res.data ? res.data.rows : []
  // Em quantas quantidades o produto está tabelado
  const quantities = new Set(
    rows.flatMap((row) => row.tiers.map((tier) => tier.from)),
  ).size

  return (
    // A tabela é preço: só para quem edita o produto e vê valores
    <PermissionGate
      requireAll
      permissions={['product_settings:products:edit', 'values:values:view']}
    >
      <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-1">
        {quantities > 0 ? (
          <>
            <p className="text-sm text-gray-700">
              {quantities === 1
                ? 'Tabelado em 1 quantidade'
                : `Tabelado em ${quantities} quantidades`}
            </p>
            <Button
              type="button"
              variant="link"
              className="h-auto p-0"
              onClick={() => setOpen(true)}
            >
              Editar a tabela
            </Button>
          </>
        ) : (
          <Button
            type="button"
            size="sm"
            variant="neutralOutline"
            LeftIcon={IconTable}
            onClick={() => setOpen(true)}
          >
            Configurar preço por quantidade
          </Button>
        )}
      </div>
      <PriceTableDialog
        open={open}
        onOpenChange={setOpen}
        productId={props.productId}
        productName={props.productName}
        basePriceCents={props.basePriceCents}
        minQuantity={props.minQuantity}
        onSaved={props.onSaved}
      />
    </PermissionGate>
  )
}
