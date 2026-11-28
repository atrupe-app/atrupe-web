'use client'

// O contrato de locação do orçamento (LC-15, área 14, LITE). À esquerda, a
// folha, com os dados do orçamento; à direita, o modelo com as cláusulas da
// empresa. A empresa pode ter mais de um modelo (outdoor e painéis, eventos)
// e escolhe qual vale para este contrato. Quando o orçamento tem outros
// itens além da locação, "O que entra no contrato" escolhe entre todos os
// itens e só a locação (Maicol, 28/11/2026). Imprimir usa a impressão do
// navegador, que também salva em PDF.

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  IconArrowLeft,
  IconPlus,
  IconPrinter,
  IconTrash,
} from '@tabler/icons-react'

import { ActionButton } from '@/components/common/ActionButton'
import { PermissionGate } from '@/components/common/PermissionGate'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useRouter } from '@/hooks/useRouter'
import { getItem } from '@/actions/_cruds'
import {
  createContractModel,
  deleteContractModel,
  getContractModels,
  saveContractModel,
  type ContractClause,
  type ContractModel,
} from '@/actions/rental'

import { ContractSheet, type ContractData } from './ContractSheet'

const EDIT_MODEL = ['company_settings:company:edit']
const MODELS_KEY = ['rental-contract-models']

export function RentalContractPage({ quotationId }: { quotationId: string }) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [scope, setScope] = useState<'ALL' | 'RENTAL'>('ALL')
  const [modelId, setModelId] = useState<string>('')
  // As cláusulas em edição do modelo escolhido
  const [draft, setDraft] = useState<ContractClause[] | null>(null)
  const [saving, setSaving] = useState(false)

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

  useEffect(() => {
    setDraft(null)
  }, [model?.id])

  if (isLoading) return <div className="p-4">Carregando o contrato…</div>
  if (!pdfRes)
    return <div className="p-4">Não foi possível abrir este orçamento.</div>

  const rentals = pdfRes.quotationItems.filter((item) => item.rental)
  const hasOthers = rentals.length < pdfRes.quotationItems.length
  const number = [pdfRes.quotation?.number, pdfRes.quotation?.seriesCode]
    .filter(Boolean)
    .join('-')
  const clauses = draft ?? model?.clauses ?? []
  const shownModel: ContractModel | undefined = model
    ? { ...model, clauses }
    : undefined

  const setModels = (data: ContractModel[]) =>
    queryClient.setQueryData(MODELS_KEY, { success: true, data, message: '' })

  const saveClauses = async () => {
    if (!model || !draft) return
    setSaving(true)
    const res = await saveContractModel(model.id, { clauses: draft })
    setSaving(false)
    if (!res.success) {
      toast.error(res.message)
      return
    }
    setModels(res.data)
    setDraft(null)
    toast.success('Modelo do contrato salvo')
  }

  const newModel = async () => {
    const res = await createContractModel({
      name: `Modelo ${models.length + 1}`,
      clauses: model?.clauses ?? [],
    })
    if (!res.success) {
      toast.error(res.message)
      return
    }
    setModels(res.data)
    setModelId(res.data[res.data.length - 1]?.id ?? '')
  }

  const removeModel = async () => {
    if (!model) return
    const res = await deleteContractModel(model.id)
    if (!res.success) {
      toast.error(res.message)
      return
    }
    setModels(res.data)
    setModelId('')
  }

  const rename = async (name: string) => {
    if (!model || !name.trim() || name.trim() === model.name) return
    const res = await saveContractModel(model.id, { name: name.trim() })
    if (!res.success) {
      toast.error(res.message)
      return
    }
    setModels(res.data)
  }

  const patchClause = (index: number, changes: Partial<ContractClause>) =>
    setDraft(
      clauses.map((clause, i) =>
        i === index ? { ...clause, ...changes } : clause,
      ),
    )

  return (
    <TooltipProvider>
      {/* Na impressão sai só a folha: a regra está em globals.css */}
      <div className="space-y-4 p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <Button
            type="button"
            variant="neutralOutline"
            LeftIcon={IconArrowLeft}
            onClick={() => router.push(`/vendas/orcamentos/${quotationId}`)}
          >
            Voltar ao orçamento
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
          </div>
        </div>

        {!rentals.length && (
          <p className="rounded-lg border border-gray-200 bg-white p-4 text-sm text-gray-700">
            Este orçamento não tem item de locação. O contrato sai do orçamento
            que tem um produto do tipo Locação.
          </p>
        )}

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
          <div className="rounded-xl bg-gray-100 p-6">
            <ContractSheet
              data={pdfRes}
              model={shownModel}
              rentalOnly={scope === 'RENTAL' && hasOthers}
              number={number}
            />
          </div>

          <PermissionGate permissions={EDIT_MODEL}>
            <Card className="h-fit">
              <CardHeader>
                <CardTitle>Modelo do contrato</CardTitle>
                <CardDescription>
                  As cláusulas valem para todos os contratos deste modelo. As
                  partes, o bem, o período, os valores e as parcelas vêm do
                  orçamento.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 px-6 pb-6">
                {model && (
                  <div className="flex items-end gap-2">
                    <div className="flex-1 space-y-1.5">
                      <label
                        htmlFor="contract-model-name"
                        className="text-sm font-medium"
                      >
                        Nome do modelo
                      </label>
                      <Input
                        id="contract-model-name"
                        key={model.id}
                        defaultValue={model.name}
                        maxLength={80}
                        onBlur={(event) => rename(event.target.value)}
                      />
                    </div>
                    <ActionButton
                      Icon={IconTrash}
                      variant="errorGhost"
                      tooltip="Excluir este modelo"
                      disabled={models.length <= 1}
                      onClick={removeModel}
                    />
                  </div>
                )}

                {clauses.map((clause, index) => (
                  <div
                    key={index}
                    className="space-y-2 rounded-lg border border-gray-200 p-3"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-gray-700">
                        {index + 1}ª
                      </span>
                      <Input
                        aria-label={`Título da cláusula ${index + 1}`}
                        value={clause.title}
                        maxLength={120}
                        onChange={(event) =>
                          patchClause(index, { title: event.target.value })
                        }
                      />
                      <ActionButton
                        Icon={IconTrash}
                        variant="errorGhost"
                        tooltip="Remover cláusula"
                        onClick={() =>
                          setDraft(clauses.filter((_, i) => i !== index))
                        }
                      />
                    </div>
                    <Textarea
                      aria-label={`Texto da cláusula ${index + 1}`}
                      rows={4}
                      value={clause.text}
                      onChange={(event) =>
                        patchClause(index, { text: event.target.value })
                      }
                    />
                  </div>
                ))}

                <div className="flex flex-wrap justify-between gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="neutralOutline"
                    LeftIcon={IconPlus}
                    onClick={() =>
                      setDraft([...clauses, { title: '', text: '' }])
                    }
                  >
                    Nova cláusula
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={saveClauses}
                    isLoading={saving}
                    disabled={!draft || saving}
                  >
                    Salvar cláusulas
                  </Button>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="neutralOutline"
                  LeftIcon={IconPlus}
                  onClick={newModel}
                >
                  Novo modelo a partir deste
                </Button>
              </CardContent>
            </Card>
          </PermissionGate>
        </div>
      </div>
    </TooltipProvider>
  )
}
