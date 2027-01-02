'use client'

// O primeiro orçamento, com o caminho para imprimir a proposta e para abrir.

import { useState } from 'react'
import { IconArrowRight, IconPrinter } from '@tabler/icons-react'

import { PrintQuotationDialog } from '@/components/common/PrintQuotation/PrintQuotationDialog'
import { Button } from '@/components/ui/button'
import { useMoney } from '@/hooks/useMoney'
import { useRouter } from '@/hooks/useRouter'
import type { SetupQuotation } from '@/types/account-setup'
import { Panel } from './pieces'
import { plural } from './units'

export function QuotationRow({ quotation }: { quotation: SetupQuotation }) {
  const router = useRouter()
  const money = useMoney()
  const [printing, setPrinting] = useState(false)

  return (
    <Panel className="flex flex-wrap items-center gap-2 px-4 py-3.5">
      <div className="min-w-0 flex-[1_1_220px]">
        <p className="text-sm font-semibold text-gray-800">
          Orçamento {quotation.reference}
        </p>
        <p className="text-sm text-gray-600">
          {[quotation.client, plural(quotation.items, 'item', 'itens')]
            .filter(Boolean)
            .join(' · ')}
          {' · '}
          <span className="font-medium text-success-700">
            {money(quotation.value)}
          </span>
        </p>
      </div>
      <Button
        type="button"
        variant="neutralOutline"
        LeftIcon={IconPrinter}
        className="max-lg:h-11 max-lg:flex-1"
        onClick={() => setPrinting(true)}
      >
        Imprimir a proposta
      </Button>
      <Button
        type="button"
        variant="neutralOutline"
        RightIcon={IconArrowRight}
        className="max-lg:h-11"
        onClick={() => router.push(`/vendas/orcamentos/${quotation.id}`)}
      >
        Abrir
      </Button>
      <PrintQuotationDialog
        type="quotation"
        quotationId={quotation.id}
        open={printing}
        onOpenChange={setPrinting}
      />
    </Panel>
  )
}
