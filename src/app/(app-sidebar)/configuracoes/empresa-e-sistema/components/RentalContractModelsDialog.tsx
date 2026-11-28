'use client'

// Os modelos do contrato de locação (LC-15, área 14). Ficam aqui, em
// Configurações, como os outros padrões da empresa (Maicol, 28/11/2026): a
// página do contrato só escolhe o modelo. As cláusulas valem para todos os
// contratos do modelo; as partes, o bem, o período, os valores e as parcelas
// vêm do orçamento. A empresa pode ter mais de um modelo (outdoor e painéis,
// eventos).

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { IconArrowRight, IconPlus, IconTrash } from '@tabler/icons-react'

import { ActionButton } from '@/components/common/ActionButton'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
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
import {
  createContractModel,
  deleteContractModel,
  getContractModels,
  saveContractModel,
  type ContractClause,
  type ContractModel,
} from '@/actions/rental'

const MODELS_KEY = ['rental-contract-models']

export function RentalContractModelsDialog() {
  const [open, setOpen] = useState(false)
  const queryClient = useQueryClient()
  const [modelId, setModelId] = useState('')
  // O nome e as cláusulas em edição do modelo escolhido
  const [name, setName] = useState('')
  const [clauses, setClauses] = useState<ContractClause[]>([])
  const [changed, setChanged] = useState(false)
  const [saving, setSaving] = useState(false)

  const { data: res } = useQuery({
    queryKey: MODELS_KEY,
    queryFn: () => getContractModels(),
    enabled: open,
  })
  const models = res?.data ?? []
  const model = models.find((item) => item.id === modelId) ?? models[0]

  useEffect(() => {
    setName(model?.name ?? '')
    setClauses(model?.clauses ?? [])
    setChanged(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model?.id, JSON.stringify(model?.clauses), model?.name])

  const setModels = (data: ContractModel[]) =>
    queryClient.setQueryData(MODELS_KEY, { success: true, data, message: '' })

  const edit = (next: ContractClause[]) => {
    setClauses(next)
    setChanged(true)
  }

  const save = async () => {
    if (!model) return
    setSaving(true)
    const result = await saveContractModel(model.id, { name, clauses })
    setSaving(false)
    if (!result.success) {
      toast.error(result.message)
      return
    }
    setModels(result.data)
    toast.success('Modelo do contrato salvo')
  }

  const create = async () => {
    const result = await createContractModel({
      name: `Modelo ${models.length + 1}`,
      clauses,
    })
    if (!result.success) {
      toast.error(result.message)
      return
    }
    setModels(result.data)
    setModelId(result.data[result.data.length - 1]?.id ?? '')
  }

  const remove = async () => {
    if (!model) return
    const result = await deleteContractModel(model.id)
    if (!result.success) {
      toast.error(result.message)
      return
    }
    setModels(result.data)
    setModelId('')
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" RightIcon={IconArrowRight} className="w-full">
          Configurar
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Contrato de locação</DialogTitle>
          <DialogDescription>
            As cláusulas valem para todos os contratos deste modelo. As partes,
            o bem, o período, os valores e as parcelas vêm do orçamento.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="flex flex-col gap-4">
          <TooltipProvider>
            <div className="flex flex-wrap items-end gap-2">
              <div className="flex-[1_0_200px] space-y-1.5">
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
              <Button
                type="button"
                variant="neutralOutline"
                LeftIcon={IconPlus}
                onClick={create}
              >
                Novo modelo a partir deste
              </Button>
              <ActionButton
                Icon={IconTrash}
                variant="errorGhost"
                tooltip="Excluir este modelo"
                disabled={models.length <= 1}
                onClick={remove}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="contract-model-name"
                className="text-sm font-medium"
              >
                Nome do modelo
              </label>
              <Input
                id="contract-model-name"
                value={name}
                maxLength={80}
                onChange={(event) => {
                  setName(event.target.value)
                  setChanged(true)
                }}
              />
            </div>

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
                      edit(
                        clauses.map((item, i) =>
                          i === index
                            ? { ...item, title: event.target.value }
                            : item,
                        ),
                      )
                    }
                  />
                  <ActionButton
                    Icon={IconTrash}
                    variant="errorGhost"
                    tooltip="Remover cláusula"
                    onClick={() => edit(clauses.filter((_, i) => i !== index))}
                  />
                </div>
                <Textarea
                  aria-label={`Texto da cláusula ${index + 1}`}
                  rows={4}
                  value={clause.text}
                  onChange={(event) =>
                    edit(
                      clauses.map((item, i) =>
                        i === index
                          ? { ...item, text: event.target.value }
                          : item,
                      ),
                    )
                  }
                />
              </div>
            ))}
            <div>
              <Button
                type="button"
                size="sm"
                variant="neutralOutline"
                LeftIcon={IconPlus}
                onClick={() => edit([...clauses, { title: '', text: '' }])}
              >
                Nova cláusula
              </Button>
            </div>
          </TooltipProvider>
        </DialogBody>
        <DialogFooter>
          <Button
            type="button"
            variant="neutralOutline"
            onClick={() => setOpen(false)}
          >
            Fechar
          </Button>
          <Button
            type="button"
            onClick={save}
            isLoading={saving}
            disabled={!changed || saving || !name.trim()}
          >
            Salvar modelo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
