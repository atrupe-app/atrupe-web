'use client'

// O contrato de locação do orçamento (LC-15, área 14, LITE): a folha, com os
// dados do orçamento e as cláusulas do modelo. Os modelos são editados em
// Configurações › Empresa e sistema › Contrato de locação (Maicol,
// 28/11/2026); aqui a pessoa só escolhe qual vale para este contrato. Quando o orçamento tem outros
// itens além da locação, "O que entra no contrato" escolhe entre todos os
// itens e só a locação (Maicol, 28/11/2026). Imprimir usa a impressão do
// navegador, que também salva em PDF.

import { HelpButton } from '@/components/common/HelpButton'
import { PrintSignature } from '@/components/common/PrintSignature'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { IconArrowLeft, IconPrinter } from '@tabler/icons-react'

import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useRouter } from '@/hooks/useRouter'
import { getItem } from '@/actions/_cruds'
import { getContractModels } from '@/actions/rental'

import { ContractSheet, type ContractData } from './ContractSheet'

const MODELS_KEY = ['rental-contract-models']

export function RentalContractPage({ quotationId }: { quotationId: string }) {
  const router = useRouter()
  const [scope, setScope] = useState<'ALL' | 'RENTAL'>('ALL')
  const [modelId, setModelId] = useState<string>('')

  const { data: pdfRes, isLoading } = useQuery({
    queryKey: ['rental-contract', quotationId],
    queryFn: async () => {
      const res = await getItem({
        route: `sale/quotation/${quotationId}/pdf-data`,
      })
      return res.success ? (res.data as ContractData) : null
    },
  })
  const { data: modelsRes } = useQuery({
    queryKey: MODELS_KEY,
    queryFn: () => getContractModels(),
  })
  const models = modelsRes?.data ?? []
  const model = models.find((item) => item.id === modelId) ?? models[0]

  if (isLoading) return <div className="p-4">Carregando o contrato…</div>
  if (!pdfRes)
    return <div className="p-4">Não foi possível abrir este orçamento.</div>

  const items = Array.isArray(pdfRes.quotationItems)
    ? pdfRes.quotationItems
    : []
  const rentals = items.filter((item) => item.rental)
  const hasOthers = rentals.length < items.length
  const number = [pdfRes.quotation?.number, pdfRes.quotation?.seriesCode]
    .filter(Boolean)
    .join('-')

  return (
    <>
      {/* Na impressão sai só a folha: a regra está em globals.css */}
      <div className="space-y-4 p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <Button
            type="button"
            variant="neutralOutline"
            LeftIcon={IconArrowLeft}
            // Volta para de onde veio: o orçamento ou a ordem de serviço
            onClick={() => router.back()}
          >
            Voltar
          </Button>
          <div className="flex flex-wrap items-end gap-3">
            {models.length > 1 && (
              <div className="w-56 space-y-1.5">
                <label htmlFor="contract-model" className="text-sm font-medium">
                  Modelo do contrato
                </label>
                <Select value={model?.id ?? ''} onValueChange={setModelId}>
                  <SelectTrigger id="contract-model">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {models.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            {hasOthers && rentals.length > 0 && (
              <div className="w-56 space-y-1.5">
                <label htmlFor="contract-scope" className="text-sm font-medium">
                  O que entra no contrato
                </label>
                <Select
                  value={scope}
                  onValueChange={(value) => setScope(value as 'ALL' | 'RENTAL')}
                >
                  <SelectTrigger id="contract-scope">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Todos os itens</SelectItem>
                    <SelectItem value="RENTAL">Só a locação</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            <Button
              type="button"
              LeftIcon={IconPrinter}
              disabled={!rentals.length}
              onClick={() => window.print()}
            >
              Imprimir contrato
            </Button>
            <HelpButton />
          </div>
        </div>

        {!rentals.length && (
          <p className="rounded-lg border border-gray-200 bg-white p-4 text-sm text-gray-700">
            Este orçamento não tem item de locação. O contrato sai do orçamento
            que tem um produto do tipo Locação.
          </p>
        )}

        <div>
          <div className="rounded-xl bg-gray-100 p-6">
            <ContractSheet
              data={pdfRes}
              model={model}
              rentalOnly={scope === 'RENTAL' && hasOthers}
              number={number}
            />
            {/* O contrato vai ao cliente: só a data (SEG-3) */}
            <PrintSignature modo="data" />
          </div>
        </div>
      </div>
    </>
  )
}
