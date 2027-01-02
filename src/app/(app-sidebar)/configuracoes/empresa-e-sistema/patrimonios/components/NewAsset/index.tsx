'use client'

// "Novo patrimônio" como no desenho original do PRO (Figma "Empresas e
// Sistemas", telas 03.05 a 03.10; Maicol, 19/12/2026): um cadastro curto em
// que o Tipo vem primeiro e muda os campos. Sempre Tipo, Nome, Setor, Data e
// Valor da aquisição; a média mensal entra conforme o tipo (impressão, km,
// horas), e um aviso diz como aquele bem vende. O tipo define o
// agrupamento, o detalhamento e a unidade, que não são mais perguntados.
// Depreciação, custos, qualidades e impressão ficam na tela do patrimônio,
// que abre em seguida.
//
// O tipo não é gravado: é uma pergunta de entrada que escolhe os campos. A
// impressora gráfica pergunta também o processo (gráfica rápida ou offset),
// que não existia no desenho original.

import { cn } from '@/lib/utils'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { IconPlus } from '@tabler/icons-react'

import { BrlInput } from '@/components/common/BrlInput'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { RequiredMark } from '@/components/ui/label'
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogTitle,
  DialogFooter,
  DialogHeader,
  DialogContent,
  DialogDescription,
} from '@/components/ui/dialog'
import { SelectBasic } from '@/components/common/form/FormSelect'
import { getItem } from '@/actions/_cruds'
import { createAsset } from '@/actions/asset'

import type {
  AssetKind,
  AssetRecord,
  AssetRegisterType,
  AssetUnit,
} from '../../types'
import type { GroupMemberRef } from '../../group-affinity'
import {
  SectorHint,
  AcquisitionDateHint,
  AcquisitionValueHint,
  VolumeHint,
} from '../AssetHints'

export type PrintProcess = 'quickPrint' | 'offset'

interface Props {
  // Os setores ativos da empresa, pelo id
  sectors: { value: string; label: string }[]
  // Os grupos de bens equivalentes: o bem entra num grupo pela edição
  groups?: {
    value: string
    label: string
    unit: AssetUnit
    sectorId: string | null
    members: GroupMemberRef[]
  }[]
  // Cadastrado, o bem abre na tela dele para seguir a montagem (28/10/2026).
  // `process` diz o processo escolhido para a impressora gráfica
  onCreated?: (asset: AssetRecord, process?: PrintProcess) => void
}

// Os tipos são os do PRO antigo e do desenho original. Carro, moto e
// caminhão viraram um só (Veículo): o cadastro dos três é igual
type AssetType =
  | 'common'
  | 'cnc'
  | 'visual'
  | 'graphic'
  | 'offset'
  | 'finishing'
  | 'vehicle'
  | 'rental'
const TYPES: {
  value: AssetType
  label: string
  registerType: AssetRegisterType
  kind: AssetKind
  detailed: boolean
  unit: AssetUnit
  // O rótulo da média mensal; sem ele, o tipo não pede volume
  caption?: string
  description: string
}[] = [
  {
    value: 'common',
    registerType: 'COMMON',
    label: 'Patrimônio genérico',
    kind: 'FURNITURE',
    detailed: false,
    unit: 'HR',
    description:
      'Cadastre aqui os equipamentos da sua empresa que não são impressoras, equipamentos de CNC nem veículos: móveis, computadores, ferramentas. Informe o setor a que ele pertence para a depreciação entrar no custo desse setor.',
  },
  {
    value: 'cnc',
    registerType: 'CNC',
    label: 'Equipamento CNC',
    kind: 'MACHINES',
    detailed: true,
    unit: 'HR',
    caption: 'Média mensal de horas',
    description:
      'Laser CO2, router, fiber e recorte. Depois de cadastrar, o equipamento fica disponível para as configurações, os custos e a venda por hora.',
  },
  {
    value: 'visual',
    registerType: 'VISUAL_PRINTER',
    label: 'Impressora de comunicação visual',
    kind: 'MACHINES',
    detailed: true,
    unit: 'M2',
    caption: 'Média mensal de impressão (m²)',
    description:
      'Solvente, UV, sublimática. Depois de cadastrar, a impressora fica disponível para as configurações, os custos e a venda por m².',
  },
  {
    value: 'graphic',
    registerType: 'GRAPHIC_PRINTER',
    label: 'Impressora de gráfica rápida',
    kind: 'MACHINES',
    detailed: true,
    unit: 'UN',
    caption: 'Média mensal de impressão (unidades)',
    description:
      'Impressão digital: print colorido e print preto. Depois de cadastrar, a impressora fica disponível para as configurações, os custos e a venda por unidade.',
  },
  {
    // O processo é escolhido aqui, no tipo (Maicol, 24/12/2026): antes a
    // pergunta ficava dentro do cadastro, na seção Impressão
    value: 'offset',
    registerType: 'OFFSET_PRINTER',
    label: 'Impressora offset',
    kind: 'MACHINES',
    detailed: true,
    unit: 'UN',
    caption: 'Média mensal de impressão (unidades)',
    description:
      'Impressão com chapas, acerto e tiragem. Depois de cadastrar, a máquina fica disponível para as configurações, os custos e a venda por unidade.',
  },
  {
    // A unidade é escolhida na janela: por hora (guilhotina) ou por unidade
    // (laminadora, encadernadora)
    value: 'finishing',
    registerType: 'FINISHING',
    label: 'Equipamento de acabamento',
    kind: 'MACHINES',
    detailed: true,
    unit: 'HR',
    caption: 'Média mensal de horas',
    description:
      'Guilhotina, laminadora, encadernadora, dobradeira. Depois de cadastrar, o equipamento fica disponível para as configurações, os custos e a venda pela unidade escolhida.',
  },
  {
    value: 'vehicle',
    registerType: 'VEHICLE',
    label: 'Veículo',
    kind: 'VEHICLES',
    detailed: true,
    unit: 'KM',
    caption: 'Média mensal de km rodado',
    description:
      'Carro, moto ou caminhão. Depois de cadastrar, o veículo fica disponível para os custos e a venda por km.',
  },
  {
    // O bem que a empresa aluga entra na composição do produto de locação
    // como qualquer máquina, medido em dias (Maicol, 01/01/2027)
    value: 'rental',
    registerType: 'RENTAL',
    label: 'Painel ou equipamento de locação',
    kind: 'MACHINES',
    detailed: true,
    unit: 'DAY',
    caption: 'Média mensal de dias alugados',
    description:
      'Outdoor, painel, painel de LED, box truss. Depois de cadastrar, ele fica disponível para as configurações, os custos (aluguel do terreno, energia, manutenção) e a composição dos produtos de locação.',
  },
]

const toNumber = (value: string) => Number(String(value).replace(',', '.')) || 0

export function NewAssetModal({ sectors, onCreated }: Props) {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [type, setType] = useState<AssetType | ''>('')
  const [name, setName] = useState('')
  const [sectorId, setSectorId] = useState('')
  const [productivity, setProductivity] = useState('')
  const [finishingUnit, setFinishingUnit] = useState<'HR' | 'UN'>('HR')
  const [acquisitionDate, setAcquisitionDate] = useState('')
  const [acquisitionValue, setAcquisitionValue] = useState('')

  // O que a empresa ligou em O que a empresa faz: só então a impressora
  // gráfica entra na lista, e com as duas ligadas ela pergunta o processo
  const { data: lines } = useQuery({
    enabled: open,
    staleTime: 60_000,
    queryKey: ['company-business-lines'],
    queryFn: async () => {
      const res = await getItem({ route: '/company/business-lines' })
      return res.success
        ? (res.data as {
            worksWithQuickPrint?: boolean
            worksWithOffset?: boolean
            worksWithRental?: boolean
          })
        : null
    },
  })
  // A impressora de cada processo e o bem de locação só entram na lista
  // com o processo ligado
  // em O que a empresa faz
  const types = TYPES.filter(
    (item) =>
      (item.value !== 'graphic' || lines?.worksWithQuickPrint) &&
      (item.value !== 'offset' || lines?.worksWithOffset) &&
      (item.value !== 'rental' || lines?.worksWithRental),
  )
  const current = TYPES.find((item) => item.value === type) ?? null
  const unit: AssetUnit =
    type === 'finishing' ? finishingUnit : (current?.unit ?? 'HR')
  const caption =
    type === 'finishing' && finishingUnit === 'UN'
      ? 'Média mensal de unidades'
      : current?.caption
  const chosenProcess: PrintProcess | undefined =
    type === 'graphic' ? 'quickPrint' : type === 'offset' ? 'offset' : undefined

  const reset = () => {
    setType('')
    setName('')
    setSectorId('')
    setProductivity('')
    setFinishingUnit('HR')
    setAcquisitionDate('')
    setAcquisitionValue('')
  }

  // Trava na hora do clique: dois cliques seguidos gravavam duas vezes, como
  // no lançamento de custo (30/12/2026)
  const savingRef = useRef(false)
  const { mutate, isPending } = useMutation({
    mutationFn: async () =>
      createAsset({
        name,
        kind: current!.kind,
        registerType: current!.registerType,
        sectorId,
        detailed: current!.detailed,
        imageUrl: null,
        groupId: null,
        unit: current!.detailed ? unit : null,
        monthlyProductivity: current!.detailed
          ? toNumber(productivity) || null
          : null,
        acquisitionDate: acquisitionDate || null,
        acquisitionValue: Math.round(toNumber(acquisitionValue) * 100),
      }),
    onSuccess: (response) => {
      if (!response.success) return toast.error(response.message)

      toast.success('Patrimônio cadastrado')
      queryClient.invalidateQueries({ queryKey: ['assets'] })
      const picked = chosenProcess
      reset()
      setOpen(false)
      if (response.data) onCreated?.(response.data, picked)
    },
    onError: () => toast.error('Erro ao cadastrar o patrimônio'),
    onSettled: () => {
      savingRef.current = false
    },
  })
  const save = () => {
    if (savingRef.current) return
    savingRef.current = true
    mutate()
  }

  const ready =
    !!current && !!name.trim() && !!sectorId && toNumber(acquisitionValue) > 0

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setOpen(value)
        if (!value) reset()
      }}
    >
      <Button LeftIcon={IconPlus} onClick={() => setOpen(true)}>
        Novo patrimônio
      </Button>
      <DialogContent className="sm:max-w-[760px]">
        <DialogHeader>
          <DialogTitle>Novo patrimônio</DialogTitle>
          <DialogDescription className="sr-only">
            Cadastro rápido do bem. A depreciação, os custos e as configurações
            produtivas ficam na tela do patrimônio, que abre em seguida.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <SelectBasic
              name="asset-type"
              label="Tipo"
              requiredMark
              placeholder="Selecione"
              value={type}
              onChange={(value) => {
                setType(value as AssetType)
                setProductivity('')
              }}
              options={types.map((item) => ({
                value: item.value,
                label: item.label,
              }))}
            />
            <div className="space-y-1.5">
              <label htmlFor="asset-name" className="text-sm font-medium">
                Nome
                <RequiredMark />
              </label>
              <Input
                id="asset-name"
                value={name}
                placeholder="Digite"
                onChange={(event) => setName(event.target.value)}
              />
            </div>
          </div>
          {current && (
            <>
              {/* Em grade, para as linhas fecharem: quatro campos em duas
                  linhas de dois; senão, três por linha */}
              <div
                className={cn(
                  'grid grid-cols-1 items-end gap-4',
                  caption && type !== 'finishing'
                    ? 'md:grid-cols-2'
                    : 'md:grid-cols-3',
                )}
              >
                <div>
                  <SelectBasic
                    name="sector"
                    label="Setor"
                    requiredMark
                    labelSuffix={<SectorHint />}
                    placeholder="Selecione"
                    value={sectorId}
                    onChange={setSectorId}
                    options={sectors}
                    emptyMessage="Nenhum setor ativo"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <label htmlFor="asset-date" className="text-sm font-medium">
                      Data da aquisição
                    </label>
                    <AcquisitionDateHint />
                  </div>
                  <Input
                    id="asset-date"
                    type="date"
                    value={acquisitionDate}
                    onChange={(event) => setAcquisitionDate(event.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <label
                      htmlFor="asset-value"
                      className="text-sm font-medium"
                    >
                      Valor da aquisição
                      <RequiredMark />
                    </label>
                    <AcquisitionValueHint />
                  </div>
                  <BrlInput
                    id="asset-value"
                    value={Math.round(Number(acquisitionValue || 0) * 100)}
                    onChange={(cents) =>
                      setAcquisitionValue(cents ? String(cents / 100) : '')
                    }
                  />
                </div>
                {type === 'finishing' && (
                  <div>
                    <SelectBasic
                      name="asset-unit"
                      label="Unidade"
                      value={finishingUnit}
                      onChange={(value) =>
                        setFinishingUnit(value as 'HR' | 'UN')
                      }
                      options={[
                        { value: 'HR', label: 'Hora' },
                        { value: 'UN', label: 'Unidade' },
                      ]}
                    />
                  </div>
                )}
                {caption && (
                  <div
                    className={cn(
                      'space-y-1.5',
                      type === 'finishing' && 'md:col-span-2',
                    )}
                  >
                    <div className="flex items-center gap-1.5">
                      <label
                        htmlFor="asset-productivity"
                        className="text-sm font-medium"
                      >
                        {caption}
                      </label>
                      <VolumeHint />
                    </div>
                    <Input
                      id="asset-productivity"
                      inputMode="decimal"
                      value={productivity}
                      placeholder="Digite"
                      onChange={(event) => setProductivity(event.target.value)}
                    />
                  </div>
                )}
              </div>
              <p className="rounded-lg border border-warning-200 bg-warning-25 px-3 py-2 text-sm text-gray-700">
                {current.description}
              </p>
            </>
          )}
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="neutralOutline">
              Cancelar
            </Button>
          </DialogClose>
          <Button isLoading={isPending} disabled={!ready} onClick={save}>
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
