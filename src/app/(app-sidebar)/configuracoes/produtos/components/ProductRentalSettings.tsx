'use client'

// A locação do produto (área 14, LITE; 28/11/2026). Sem regra de preço
// própria: o produto tem um período (dias) e o valor é o preço de venda dele.
// Com variações, cada variação é um período (Diária, Bissemana, Mês), como P,
// M e G, e os dias ficam em cada uma. O bem único não aluga o mesmo período
// duas vezes. Os dados do ponto entram na proposta e no contrato. No produto
// que já existe, grava por ação (botão Salvar). No cadastro novo (Lista Lite
// 30/11/2026, item 3), o bloco já aparece e o que foi preenchido é gravado
// junto com o produto, como as variações.

import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { useQuery, useQueryClient } from '@tanstack/react-query'

import { InfoHint } from '@/components/common/InfoHint'
import { SearchSelectBasic } from '@/components/common/form/SearchSelectBasic'
import { PermissionGate } from '@/components/common/PermissionGate'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'

import { FEATURES } from '@/consts/features'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import {
  getRentalAssets,
  getRentalSettings,
  saveRentalSettings,
  type RentalSettings,
  type RentalSpot,
} from '@/actions/rental'

const EDIT = ['product_settings:products:edit']

const EMPTY_SPOT: RentalSpot = {
  address: '',
  face: '',
  lit: false,
  artSize: '',
}

const daysOrNull = (value: string) => {
  const days = Math.floor(Number(value))
  return value.trim() === '' || !Number.isFinite(days) || days < 1 ? null : days
}

// O que o cadastro novo guarda até o produto existir. Os dias de cada
// variação vão pelo nome: a variação ainda não tem id
export type PendingRental = {
  days: number | null
  single: boolean
  spot: RentalSpot
  // Só vai no plano com o patrimônio (PRO)
  assetId?: string | null
  variationDays: { name: string; days: number | null }[]
}

type Props = {
  // Nulo no cadastro novo: fica na tela e é gravado depois que o produto
  // existe
  productId: string | null
  // As variações digitadas no cadastro novo
  pendingVariations?: { name: string }[]
  onLocalChange?: (rental: PendingRental) => void
}

export function ProductRentalSettings({
  productId,
  pendingVariations,
  onLocalChange,
}: Props) {
  const queryClient = useQueryClient()
  // O custo do painel vem do patrimônio (PRO; Maicol, 01/01/2027)
  const { hasFeature } = usePlanFeatures()
  const hasAssets = hasFeature(FEATURES.COSTS.COST_BASE)
  const { data: assets, isLoading: assetsLoading } = useQuery({
    queryKey: ['rental-assets'],
    queryFn: () => getRentalAssets(),
    enabled: hasAssets,
  })
  const [assetId, setAssetId] = useState('')
  // As variações são gravadas por outra ação: a lista daqui acompanha a delas
  const { data: variationsData } = useQuery<unknown>({
    queryKey: ['product-variations', productId],
    enabled: false,
  })
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['rental-settings', productId],
    queryFn: () => getRentalSettings(productId as string),
    enabled: !!productId,
  })
  const pendingNames = Array.from(
    new Set(
      (pendingVariations ?? [])
        .map((variation) => variation.name.trim())
        .filter(Boolean),
    ),
  ).join('\n')
  // No cadastro novo não há o que ler: o bloco começa vazio, com uma linha
  // para cada variação digitada
  const pendingSettings = useMemo<RentalSettings>(
    () => ({
      isRental: true,
      days: null,
      single: false,
      spot: null,
      variations: pendingNames
        ? pendingNames
            .split('\n')
            .map((name) => ({ id: name, name, days: null }))
        : [],
    }),
    [pendingNames],
  )
  const settings = productId ? data?.data : pendingSettings

  const [days, setDays] = useState('')
  const [single, setSingle] = useState(false)
  const [spot, setSpot] = useState<RentalSpot>(EMPTY_SPOT)
  // Os dados do ponto só aparecem para quem diz que o produto é um ponto
  // fixo (Maicol, 21/12/2026): no box truss e no que não tem endereço, os
  // campos confundiam. O produto que já tem algum dado abre ligado
  const [hasSpot, setHasSpot] = useState(false)
  const [variationDays, setVariationDays] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (variationsData) refetch()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variationsData])

  useEffect(() => {
    // No cadastro novo o que a pessoa digitou fica: só o produto gravado
    // traz valores para mostrar
    if (!settings || !productId) return
    setDays(settings.days === null ? '' : String(settings.days))
    setSingle(settings.single)
    setSpot(settings.spot ?? EMPTY_SPOT)
    setAssetId(settings.asset?.id ?? '')
    setHasSpot(
      !!settings.spot &&
        !!(
          settings.spot.address ||
          settings.spot.face ||
          settings.spot.artSize ||
          settings.spot.lit
        ),
    )
    setVariationDays(
      Object.fromEntries(
        settings.variations.map((variation) => [
          variation.id,
          variation.days === null ? '' : String(variation.days),
        ]),
      ),
    )
  }, [settings, productId])

  const hasVariations = !!settings && settings.variations.length > 0

  useEffect(() => {
    if (productId || !settings) return
    onLocalChange?.({
      days: hasVariations ? null : daysOrNull(days),
      single,
      spot,
      ...(hasAssets ? { assetId: assetId || null } : {}),
      variationDays: settings.variations.map((variation) => ({
        name: variation.name,
        days: daysOrNull(variationDays[variation.id] ?? ''),
      })),
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId, settings, days, single, spot, assetId, variationDays])

  if ((productId && isLoading) || !settings) return null

  // O patrimônio já ligado continua na lista mesmo depois de inativado
  const assetOptions = [
    { value: '', label: 'Não informado' },
    ...(settings.asset &&
    !(assets ?? []).some((asset) => asset.id === settings.asset?.id)
      ? [settings.asset]
      : []
    )
      .concat(assets ?? [])
      .map((asset) => ({ value: asset.id, label: asset.name })),
  ]

  const handleSave = async () => {
    if (!productId) return
    setSaving(true)
    const res = await saveRentalSettings(productId, {
      ...(hasVariations ? {} : { days: daysOrNull(days) }),
      single,
      spot,
      ...(hasAssets ? { assetId: assetId || null } : {}),
      variations: settings.variations.map((variation) => ({
        id: variation.id,
        days: daysOrNull(variationDays[variation.id] ?? ''),
      })),
    })
    setSaving(false)
    if (!res.success) {
      toast.error(res.message)
      return
    }
    toast.success('Locação do produto salva')
    queryClient.invalidateQueries({ queryKey: ['rental-settings', productId] })
  }

  return (
    <div className="w-full space-y-4 rounded-xl border border-gray-200 bg-white p-4">
      <div className="flex items-center gap-1.5">
        <h4 className="type-card-title">Locação</h4>
        <InfoHint title="Locação">
          <p>
            O produto de locação é vendido por período. O valor do período é o
            preço de venda do produto, e os dias dizem quando a locação termina:
            a bissemana que começa em 01/12 vai até 14/12.
          </p>
          <p>
            Para vender o mesmo bem por dia, por bissemana e por mês, cadastre
            uma variação para cada período, cada uma com o seu preço e os seus
            dias.
          </p>
          <p>
            No orçamento, a quantidade é a comum: 1 outdoor, 14 peças, 2
            anúncios. Para um tempo maior, o vendedor acrescenta outra linha ou
            escolhe um período maior.
          </p>
        </InfoHint>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
        {hasVariations ? (
          <div className="space-y-2 md:col-span-2">
            <p className="text-sm font-medium">Dias de cada período</p>
            <p className="text-xs text-gray">
              Cada variação do produto é um período. Sem os dias, o período vale
              1 dia.
            </p>
            {settings.variations.map((variation) => (
              <div key={variation.id} className="flex items-center gap-3">
                <label
                  htmlFor={`rental-days-${variation.id}`}
                  className="flex-1 text-sm text-gray-700"
                >
                  {variation.name}
                </label>
                <Input
                  id={`rental-days-${variation.id}`}
                  type="number"
                  min={1}
                  step="1"
                  placeholder="1"
                  className="w-28"
                  endAdornment={<span className="text-sm">dias</span>}
                  value={variationDays[variation.id] ?? ''}
                  onChange={(event) =>
                    setVariationDays((current) => ({
                      ...current,
                      [variation.id]: event.target.value,
                    }))
                  }
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="rental-days" className="text-sm font-medium">
              Dias do período
            </label>
            <Input
              id="rental-days"
              type="number"
              min={1}
              step="1"
              placeholder="1"
              endAdornment={<span className="text-sm">dias</span>}
              value={days}
              onChange={(event) => setDays(event.target.value)}
            />
            <p className="text-xs text-gray">
              Diária = 1, bissemana = 14, mês = 30. O preço de venda do produto
              é o valor deste período.
            </p>
          </div>
        )}

        {hasAssets && (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-1.5">
              <label htmlFor="rental-asset" className="text-sm font-medium">
                Patrimônio
              </label>
              <InfoHint title="Patrimônio">
                <p>
                  Escolha o painel ou o equipamento que este produto aluga. Os
                  custos dele, como o aluguel do terreno, a energia e a
                  manutenção, ficam no cadastro do patrimônio.
                </p>
                <p>
                  O resultado de cada um aparece em Relatórios, em Resultado da
                  locação.
                </p>
              </InfoHint>
            </div>
            <SearchSelectBasic
              id="rental-asset"
              options={assetOptions}
              value={assetId}
              onChange={setAssetId}
              isLoading={assetsLoading}
            />
          </div>
        )}
      </div>

      <div className="flex items-start gap-3">
        <Switch
          id="rental-single"
          checked={single}
          onCheckedChange={setSingle}
        />
        <div>
          <label htmlFor="rental-single" className="text-sm font-medium">
            Bem único: não alugar o mesmo período duas vezes
          </label>
          <p className="text-xs text-gray">
            Ligado para o outdoor e o painel inteiro. Desligado para o que
            aceita várias locações no mesmo período: peças de box truss,
            anúncios no painel de LED.
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-start gap-3">
          <Switch
            id="rental-has-spot"
            className="mt-0.5"
            checked={hasSpot}
            onCheckedChange={(checked) => {
              setHasSpot(checked)
              // Desligado, o produto fica sem dados do ponto
              if (!checked) setSpot(EMPTY_SPOT)
            }}
          />
          <div>
            <label htmlFor="rental-has-spot" className="text-sm font-medium">
              É um ponto fixo: outdoor, painel ou placa
            </label>
            <p className="text-xs text-gray">
              Ligue para informar o endereço, a face, a medida da arte e se é
              iluminado. Entram na proposta e no contrato.
            </p>
          </div>
        </div>
        {hasSpot && (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="flex flex-col gap-1.5 md:col-span-2">
              <label htmlFor="rental-address" className="text-sm font-medium">
                Endereço do ponto
              </label>
              <Input
                id="rental-address"
                maxLength={300}
                value={spot.address}
                onChange={(event) =>
                  setSpot({ ...spot, address: event.target.value })
                }
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="rental-face" className="text-sm font-medium">
                Face e sentido
              </label>
              <Input
                id="rental-face"
                maxLength={200}
                value={spot.face}
                onChange={(event) =>
                  setSpot({ ...spot, face: event.target.value })
                }
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="rental-art" className="text-sm font-medium">
                Medida da arte
              </label>
              <Input
                id="rental-art"
                maxLength={200}
                value={spot.artSize}
                onChange={(event) =>
                  setSpot({ ...spot, artSize: event.target.value })
                }
              />
            </div>
            <div className="flex items-center gap-3">
              <Switch
                id="rental-lit"
                checked={spot.lit}
                onCheckedChange={(lit) => setSpot({ ...spot, lit })}
              />
              <label htmlFor="rental-lit" className="text-sm font-medium">
                Iluminado
              </label>
            </div>
          </div>
        )}
      </div>

      {productId && (
        <PermissionGate permissions={EDIT}>
          <div className="flex justify-end">
            <Button
              type="button"
              size="sm"
              onClick={handleSave}
              isLoading={saving}
              disabled={saving}
            >
              Salvar locação
            </Button>
          </div>
        </PermissionGate>
      )}
    </div>
  )
}
