'use client'

// A aba Patrimônio da janela do bem (28/10/2026, design.md §19): o cadastro
// inteiro num lugar só. Juntou a edição rápida da lista (setor, agrupamento,
// aquisição, grupo) com a da antiga página do bem (vida útil, residual,
// depreciação). Não tem botão próprio: o Salvar do rodapé grava (PAD-5).

// React / Next
import { hasGroupAffinity, type GroupMemberRef } from '../../group-affinity'
import {
  PhotoHint,
  KindHint,
  SectorHint,
  UnitHint,
  GroupHint,
  AcquisitionDateHint,
  AcquisitionValueHint,
  UsefulLifeHint,
  ResidualHint,
  VolumeHint,
  DepreciationHint,
} from '../AssetHints'
import { InfoHint } from '@/components/common/InfoHint'
import Image from 'next/image'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

// UI
import { BrlInput } from '@/components/common/BrlInput'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { RequiredMark } from '@/components/ui/label'

// Components
import { SelectBasic } from '@/components/common/form/FormSelect'
import { CompositionsWarning } from '../CompositionsWarning'
import { ProductFormAccordion } from '@/app/(app-sidebar)/configuracoes/produtos/components/ProductFormAccordion'

// Types
import type {
  AssetKind,
  AssetUnit,
  AssetRecord,
  AssetComposition,
} from '../../types'

// Actions
import { updateAsset } from '@/actions/asset'

// Hooks / Store / Consts
import { formatCurrencyToBrl } from '@/lib/utils'
import { useUploadFile } from '@/hooks/use-upload-file'
import { useImageCompression } from '@/hooks/use-image-compression'
import {
  assetKindOptions,
  assetUnitShort,
  assetUnitOptions,
} from '@/consts/assets'

// Third-party
import { toast } from 'sonner'
import { useQueryClient } from '@tanstack/react-query'

// Icons
import { IconPhoto, IconX } from '@tabler/icons-react'
import { ICON_SIZE, ICON_STROKE } from '@/components/ui/icon'

export type AssetSaveHandle = {
  dirty: boolean
  save: () => Promise<boolean>
}

interface Props {
  asset: AssetRecord
  sectors: { value: string; label: string }[]
  groups: {
    value: string
    label: string
    unit: AssetUnit
    sectorId: string | null
    // Quem já está no grupo e como trabalha: a afinidade (18/12/2026)
    members: GroupMemberRef[]
  }[]
  canEdit: boolean
  onSaveHandle: (handle: AssetSaveHandle) => void
  // Avisa se há o que mostrar em Outras configurações (o grupo de bens)
  onOtherVisible?: (visible: boolean) => void
}

export const PRODUCTION_SLOT_ID = 'asset-production-slot'
export const OTHER_SLOT_ID = 'asset-other-slot'

const fromAsset = (asset: AssetRecord) => ({
  detailed: asset.detailed,
  name: asset.name,
  kind: asset.kind,
  sectorId: asset.sectorId || '',
  groupId: asset.groupId || 'none',
  unit: (asset.unit || 'HR') as AssetUnit,
  imageUrl: asset.imageUrl || '',
  productivity:
    asset.monthlyProductivity === null ? '' : String(asset.monthlyProductivity),
  acquisitionDate: asset.acquisitionDate || '',
  acquisitionValue: String(asset.acquisitionValue / 100),
  usefulLife: asset.usefulLifeMonths ? String(asset.usefulLifeMonths) : '',
  residualPercent:
    asset.residualPercent === null ? '' : String(asset.residualPercent),
})

export function AssetForm({
  asset,
  sectors,
  groups,
  canEdit,
  onSaveHandle,
  onOtherVisible,
}: Props) {
  const queryClient = useQueryClient()
  const fileInput = useRef<HTMLInputElement>(null)
  const [form, setForm] = useState(() => fromAsset(asset))
  const [advancedOpen, setAdvancedOpen] = useState(false)
  // O lugar da carga de produção, dentro da seção Conta do patrimônio
  const [productionSlot, setProductionSlot] = useState<HTMLElement | null>(null)
  const [otherSlot, setOtherSlot] = useState<HTMLElement | null>(null)
  useEffect(() => {
    setProductionSlot(document.getElementById(PRODUCTION_SLOT_ID))
    setOtherSlot(document.getElementById(OTHER_SLOT_ID))
  }, [asset.id, asset.detailed])
  const typed = !!asset.registerType
  const unitEditable = !typed || asset.registerType === 'FINISHING'
  // As composições que perdem o custo da máquina ao simplificar (P-16): a API
  // recusa e a tela pede a confirmação no próximo Salvar
  const [conflict, setConflict] = useState<AssetComposition[]>()
  // O motivo do pedido de confirmação (entrar no grupo, simplificar…)
  const [conflictMessage, setConflictMessage] = useState<string>()
  const { compressImage, isCompressing } = useImageCompression()
  const { handleUpload, isUploading } = useUploadFile()
  const uploading = isCompressing || isUploading

  // Outro bem, ou o mesmo depois de gravar: os campos voltam ao cadastro
  useEffect(() => {
    setForm(fromAsset(asset))
    setConflict(undefined)
  }, [asset])

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((current) => ({ ...current, [key]: value }))

  const hasSetups = asset.setups.length > 0

  // O setor atual fica na lista mesmo inativo, para a edição não o perder
  const sectorOptions =
    asset.sectorId && !sectors.some((item) => item.value === asset.sectorId)
      ? [...sectors, { value: asset.sectorId, label: asset.sector || '-' }]
      : sectors

  // O grupo tem a mesma unidade e o mesmo setor do bem (P-5.2) e, desde
  // 18/12/2026, trabalha do mesmo jeito: só aparece o grupo com afinidade
  const groupOptions = groups
    .filter(
      (group) =>
        group.unit === form.unit &&
        (!group.sectorId || group.sectorId === form.sectorId) &&
        hasGroupAffinity({ id: asset.id, setups: asset.setups }, group.members),
    )
    .map((group) => ({ value: group.value, label: group.label }))

  const acquisition = Math.round(Number(form.acquisitionValue || 0) * 100)
  const residualValue = Math.round(
    (acquisition * Number(form.residualPercent || 0)) / 100,
  )
  const months = Number(form.usefulLife || 0)
  const depreciation = months
    ? Math.round((acquisition - residualValue) / months)
    : null

  const dirty =
    JSON.stringify(form) !== JSON.stringify(fromAsset(asset)) || !!conflict

  const save = useMemo(
    () => async () => {
      if (!dirty) return true
      if (!form.name.trim() || !form.sectorId || !form.acquisitionValue) {
        toast.error('Preencha nome, setor e valor da aquisição')
        return false
      }
      const response = await updateAsset({
        id: asset.id,
        name: form.name,
        kind: form.kind as AssetKind,
        sectorId: form.sectorId,
        detailed: form.detailed,
        imageUrl: form.imageUrl || null,
        // Só o detalhado tem grupo, e só um grupo que combine com ele
        groupId:
          form.detailed &&
          groupOptions.some((group) => group.value === form.groupId)
            ? form.groupId
            : null,
        unit: form.detailed ? form.unit : null,
        // Com configurações, a produtividade é a soma delas (P-31)
        ...(form.detailed && hasSetups
          ? {}
          : {
              monthlyProductivity: form.detailed
                ? Number(form.productivity) || null
                : null,
            }),
        acquisitionDate: form.acquisitionDate || null,
        acquisitionValue: acquisition,
        // Vida útil e residual daqui contam como revistos (P-26); vazios,
        // ficam como estão
        ...(months > 0 ? { usefulLifeMonths: months } : {}),
        ...(form.residualPercent !== ''
          ? { residualPercent: Number(form.residualPercent) }
          : {}),
        confirmed: Boolean(conflict),
      })
      if (response.compositions.length) {
        setConflict(response.compositions)
        setConflictMessage(response.message || undefined)
        return false
      }
      if (!response.success) {
        toast.error(response.message)
        return false
      }
      toast.success('Patrimônio atualizado')
      setConflict(undefined)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['asset', asset.id] }),
        queryClient.invalidateQueries({ queryKey: ['assets'] }),
      ])
      return true
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dirty, form, conflict, asset],
  )

  useEffect(() => {
    onSaveHandle({ dirty, save })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty, save])

  // A foto sobe pelo upload de arquivos e entra pela URL: a API recusa data
  // URL (ALT-16). Comprimida antes, pelo limite de 1 MB do upload
  const pickImage = async (file?: File | null) => {
    if (fileInput.current) fileInput.current.value = ''
    if (!file) return

    try {
      const compressed = await compressImage(file, 'large')
      const uploaded = await handleUpload([compressed])
      const url = typeof uploaded === 'string' ? uploaded : uploaded?.url

      if (url) set('imageUrl', url)
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Erro ao enviar a foto',
      )
    }
  }

  // O grupo de bens equivalentes é configuração de depois (Maicol,
  // 24/12/2026): fica em "Outras configurações", abaixo da precificação
  // Só com grupo em que o bem cabe, ou se ele já está em um (18/12/2026)
  const showGroup = groupOptions.length > 0 || form.groupId !== 'none'
  useEffect(() => {
    onOtherVisible?.(form.detailed && showGroup)
  }, [onOtherVisible, form.detailed, showGroup])

  const groupBlock = (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {/* Só aparece com grupo em que o bem cabe, ou se ele já está em
                um (18/12/2026) */}
      {showGroup && (
        <SelectBasic
          name="group"
          label="Grupo de bens equivalentes"
          labelSuffix={<GroupHint />}
          value={form.groupId}
          onChange={(value) => {
            set('groupId', value)
            // Outro grupo, outra confirmação
            setConflict(undefined)
          }}
          options={[{ value: 'none', label: 'Sem grupo' }, ...groupOptions]}
        />
      )}
    </div>
  )

  // Nada a mostrar: o bem com configuração e a unidade vinda do tipo
  const hasProductionBlock = unitEditable || !hasSetups
  const productionBlock = (
    <div>
      {/* O título é o do quadro "Carga de produção", na seção Precificação */}
      <div className="grid grid-cols-1 gap-4">
        {/* A unidade vem do tipo; só o equipamento de acabamento
                escolhe (hora ou unidade) */}
        {unitEditable && (
          <SelectBasic
            name="unit"
            label="Unidade"
            labelSuffix={<UnitHint />}
            value={form.unit}
            onChange={(value) => set('unit', value as AssetUnit)}
            options={
              typed
                ? assetUnitOptions.filter(
                    (option) => option.value === 'HR' || option.value === 'UN',
                  )
                : assetUnitOptions
            }
          />
        )}
        {/* Com configuração produtiva, o volume é a soma delas e já
            aparece no quadro de precificação de cada uma: aqui não
            repete (Maicol, 24/12/2026) */}
        {!hasSetups && (
          <div className="flex flex-col">
            <div className="mb-2 flex items-center gap-1.5">
              <label
                htmlFor="asset-productivity"
                className="text-sm font-medium"
              >
                Volume mensal previsto ({assetUnitShort[form.unit]}/mês)
              </label>
              <VolumeHint />
            </div>
            <Input
              id="asset-productivity"
              type="number"
              min={0}
              value={form.productivity}
              onChange={(event) => set('productivity', event.target.value)}
            />
          </div>
        )}
      </div>
    </div>
  )

  return (
    <fieldset disabled={!canEdit} className="space-y-5">
      {/* Com o tipo de cadastro, o detalhe de custos vem dele (Maicol,
          23/12/2026); a chave fica só no bem sem tipo */}
      {!typed && (
        <div className="flex items-start justify-between gap-4 rounded-lg border border-gray-200 p-3">
          <div>
            <div className="flex items-center gap-1.5">
              <p className="text-sm font-medium">Detalhar custos deste bem</p>
              <InfoHint title="Cadastro detalhado">
                <p>
                  Ligado, o bem ganha unidade, volume mensal previsto,
                  configurações produtivas e custos próprios (manutenção,
                  energia). É o caso das máquinas que produzem.
                </p>
                <p>
                  Desligado, o bem entra no custo do setor só pela depreciação.
                  É o caso de móveis e equipamentos que não produzem.
                </p>
              </InfoHint>
            </div>
          </div>
          <Switch
            checked={form.detailed}
            disabled={!canEdit}
            onCheckedChange={(value) => {
              set('detailed', value)
              setConflict(undefined)
            }}
            aria-label="Detalhar custos deste bem"
          />
        </div>
      )}

      {/* A foto fica à esquerda, no quadro 4:3 do cadastro de produto, e os
          campos do bem ao lado dela (Maicol, 23/12/2026) */}
      <div className="flex flex-col gap-6 md:flex-row md:items-start">
        {/* A foto maior ocupa a altura dos campos ao lado (Maicol,
            24/12/2026) */}
        <div className="w-[240px] shrink-0 space-y-1.5">
          <div className="flex items-center gap-1.5">
            <p className="text-sm font-medium">Foto do patrimônio</p>
            <PhotoHint />
          </div>
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-gray-300 bg-gray-50">
            {form.imageUrl ? (
              <Image
                fill
                unoptimized
                src={form.imageUrl}
                alt={form.name || 'Foto do patrimônio'}
                className="object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-gray-400">
                <IconPhoto
                  aria-hidden
                  size={ICON_SIZE.lg}
                  stroke={ICON_STROKE.lg}
                />
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <Button
              size="sm"
              type="button"
              variant="outline"
              isLoading={uploading}
              onClick={() => fileInput.current?.click()}
            >
              {form.imageUrl ? 'Trocar foto' : 'Adicionar foto'}
            </Button>
            {form.imageUrl && (
              <Button
                size="sm"
                type="button"
                variant="outline"
                LeftIcon={IconX}
                onClick={() => set('imageUrl', '')}
              >
                Remover
              </Button>
            )}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              ref={fileInput}
              onChange={(event) => pickImage(event.target.files?.[0])}
            />
          </div>
        </div>
        <div className="min-w-0 flex-1 space-y-4">
          <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-3">
            <div className="space-y-1.5 md:col-span-2">
              <label htmlFor="asset-name" className="text-sm font-medium">
                Nome
                <RequiredMark />
              </label>
              <Input
                id="asset-name"
                value={form.name}
                onChange={(event) => set('name', event.target.value)}
              />
            </div>
            <SelectBasic
              name="sector"
              label="Setor"
              requiredMark
              labelSuffix={<SectorHint />}
              value={form.sectorId}
              onChange={(value) => set('sectorId', value)}
              options={sectorOptions}
              emptyMessage="Nenhum setor ativo"
            />
          </div>

          <div className="space-y-2">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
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
                  value={form.acquisitionDate}
                  onChange={(event) =>
                    set('acquisitionDate', event.target.value)
                  }
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <label htmlFor="asset-value" className="text-sm font-medium">
                    Valor da aquisição
                    <RequiredMark />
                  </label>
                  <AcquisitionValueHint />
                </div>
                <BrlInput
                  id="asset-value"
                  value={Math.round(Number(form.acquisitionValue || 0) * 100)}
                  onChange={(cents) =>
                    set('acquisitionValue', cents ? String(cents / 100) : '')
                  }
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <label htmlFor="asset-life" className="text-sm font-medium">
                    Vida útil
                  </label>
                  <UsefulLifeHint />
                </div>
                <Input
                  id="asset-life"
                  type="number"
                  min={1}
                  value={form.usefulLife}
                  endAdornment={<span className="text-sm">meses</span>}
                  onChange={(event) => set('usefulLife', event.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <label
                    htmlFor="asset-residual"
                    className="text-sm font-medium"
                  >
                    Valor residual
                  </label>
                  <ResidualHint />
                </div>
                <Input
                  id="asset-residual"
                  type="number"
                  min={0}
                  max={99}
                  value={form.residualPercent}
                  endAdornment={<span className="text-sm">%</span>}
                  onChange={(event) =>
                    set('residualPercent', event.target.value)
                  }
                />
                <p className="text-sm text-gray">
                  {formatCurrencyToBrl(residualValue)}
                </p>
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-medium">Depreciação mensal</p>
                  <DepreciationHint />
                </div>
                {/* Na altura do campo ao lado, para o valor ficar na mesma linha
                    do percentual (Maicol, 24/12/2026) */}
                <p className="flex h-[var(--campo-h)] items-center text-lg font-semibold text-gray-900">
                  {depreciation === null
                    ? 'Não calculada'
                    : formatCurrencyToBrl(depreciation)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* A carga de produção e o grupo de bens equivalentes saem do resumo
          (Maicol, 24/12/2026): o resumo fica com o que é fácil, e os dois
          vão para a Conta do patrimônio, perto do custo e do preço que eles
          mudam. Sem a seção (o bem ainda não detalhado), ficam aqui */}
      {form.detailed &&
        hasProductionBlock &&
        (productionSlot
          ? createPortal(
              <fieldset disabled={!canEdit}>{productionBlock}</fieldset>,
              productionSlot,
            )
          : productionBlock)}
      {form.detailed &&
        showGroup &&
        (otherSlot
          ? createPortal(
              <fieldset disabled={!canEdit}>{groupBlock}</fieldset>,
              otherSlot,
            )
          : groupBlock)}

      {/* O agrupamento vem do tipo de cadastro; no bem sem tipo, fica nas
          configurações avançadas (Maicol, 23/12/2026) */}
      {!typed && (
        <ProductFormAccordion
          title="Configurações avançadas"
          description="O agrupamento do bem na lista de patrimônios."
          open={advancedOpen}
          onOpenChange={setAdvancedOpen}
          contentClassName="grid grid-cols-1 gap-4 md:grid-cols-3"
        >
          <SelectBasic
            name="kind"
            label="Agrupamento"
            labelSuffix={<KindHint />}
            value={form.kind}
            onChange={(value) => set('kind', value as AssetKind)}
            options={assetKindOptions}
          />
        </ProductFormAccordion>
      )}

      {conflict && (
        <CompositionsWarning
          compositions={conflict}
          message={conflictMessage}
        />
      )}
    </fieldset>
  )
}
