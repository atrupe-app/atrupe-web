'use client'

// A locação do produto (área 14, LITE; 28/11/2026). Sem regra de preço
// própria: o produto tem um período (dias) e o valor é o preço de venda dele.
// Com variações, cada variação é um período (Diária, Bissemana, Mês), como P,
// M e G, e os dias ficam em cada uma. O bem único não aluga o mesmo período
// duas vezes. Os dados do ponto entram na proposta e no contrato. Grava por
// ação (botão Salvar), depois que o produto existe.

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useQuery, useQueryClient } from '@tanstack/react-query'

import { InfoHint } from '@/components/common/InfoHint'
import { PermissionGate } from '@/components/common/PermissionGate'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'

import {
  getRentalSettings,
  saveRentalSettings,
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

export function ProductRentalSettings({ productId }: { productId: string }) {
  const queryClient = useQueryClient()
  // As variações são gravadas por outra ação: a lista daqui acompanha a delas
  const { data: variationsData } = useQuery<unknown>({
    queryKey: ['product-variations', productId],
    enabled: false,
  })
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['rental-settings', productId],
    queryFn: () => getRentalSettings(productId),
  })
  const settings = data?.data

  const [days, setDays] = useState('')
  const [single, setSingle] = useState(false)
  const [spot, setSpot] = useState<RentalSpot>(EMPTY_SPOT)
  const [variationDays, setVariationDays] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (variationsData) refetch()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variationsData])

  useEffect(() => {
    if (!settings) return
    setDays(settings.days === null ? '' : String(settings.days))
    setSingle(settings.single)
    setSpot(settings.spot ?? EMPTY_SPOT)
    setVariationDays(
      Object.fromEntries(
        settings.variations.map((variation) => [
          variation.id,
          variation.days === null ? '' : String(variation.days),
        ]),
      ),
    )
  }, [settings])

  if (isLoading || !settings) return null

  const hasVariations = settings.variations.length > 0

  const handleSave = async () => {
    setSaving(true)
    const res = await saveRentalSettings(productId, {
      ...(hasVariations ? {} : { days: daysOrNull(days) }),
      single,
      spot,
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

      {hasVariations ? (
        <div className="space-y-2">
          <p className="text-sm font-medium">Dias de cada período</p>
          <p className="text-xs text-gray">
            Cada variação do produto é um período. Sem os dias, o período vale 1
            dia.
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
        <div className="flex max-w-xs flex-col gap-1.5">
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
            Diária = 1, bissemana = 14, mês = 30. O preço de venda do produto é
            o valor deste período.
          </p>
        </div>
      )}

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
        <div>
          <p className="text-sm font-medium">Dados do ponto</p>
          <p className="text-xs text-gray">
            Opcional. Entram na proposta e no contrato.
          </p>
        </div>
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
      </div>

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
    </div>
  )
}
