'use client'

// A ficha do processo que a venda oferece (o complemento de 20/12/2026, que
// passou a se chamar processo em 29/12/2026): nome, etapa de produção, como
// cobra, preço e se acompanha o item. Usada dentro do produto e na lista de
// Processos do LITE.

// UI
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

// Components
import { InfoHint } from '@/components/common/InfoHint'
import { PermissionGate } from '@/components/common/PermissionGate'
import { SelectBasic } from '@/components/common/form/FormSelect'

import { typeBrl } from '@/components/common/BrlInput'
import { convertUnitCostToRaw } from '@/components/common/form/global-inputs/products/UnitCostInput'

// Actions / Hooks
import type { Complement } from '@/actions/product-complements'
import { useSector } from '@/hooks/queries/useSector'

// Libs
import { formatCurrencyToBrl } from '@/lib/utils'

export const COMPLEMENT_EDIT = ['product_settings:products:edit']
export const COMPLEMENT_VALUES = ['values:values:view']

// Como o complemento é cobrado: as mesmas unidades de venda do produto
export const UNITS: { value: string; label: string; short: string }[] = [
  { value: 'UNITY', label: 'Unidade (un)', short: 'un' },
  { value: 'AREA', label: 'Metro quadrado (m²)', short: 'm²' },
  { value: 'LENGTH', label: 'Metro linear (m)', short: 'm' },
  // O metro linear que conta o contorno do item (30/12/2026)
  { value: 'PERIMETER', label: 'Perímetro (m)', short: 'm de perímetro' },
  { value: 'DURATION', label: 'Tempo (h)', short: 'h' },
  { value: 'DISTANCE', label: 'Distância (km)', short: 'km' },
  { value: 'WEIGHT', label: 'Peso (kg)', short: 'kg' },
  { value: 'CAPACITY', label: 'Litro (l)', short: 'l' },
]
export const unitShort = (unitKind: string) =>
  UNITS.find((unit) => unit.value === unitKind)?.short ?? 'un'

// "Perímetro" é uma forma de cobrar da tela. No cadastro é o metro linear
// com a marca de contar o perímetro do item, e não a largura
export const PERIMETER = 'PERIMETER'

/** A forma de cobrar como a tela mostra, a partir do que está gravado. */
export const chargeOf = (complement: {
  unitKind: string
  lengthBy?: string | null
}) =>
  complement.unitKind === 'LENGTH' && complement.lengthBy === PERIMETER
    ? PERIMETER
    : complement.unitKind

/** O que o cadastro guarda da forma de cobrar escolhida na tela. */
export const chargeValues = (
  charge: string,
  cents: number,
  followsItem: boolean,
) => {
  const perimeter = charge === PERIMETER
  const unitKind = perimeter ? 'LENGTH' : charge
  return {
    unitKind,
    rawUnitCost: convertUnitCostToRaw(unitKind, cents),
    lengthBy: perimeter ? ('PERIMETER' as const) : ('WIDTH' as const),
    // O perímetro é sempre o do item em que o processo entra
    followsItem: perimeter ? true : followsItem,
  }
}

// O processo que cobra pela composição não mostra o preço tabelado: ele não
// é o que será cobrado (30/12/2026)
export const priceText = (complement: Complement) =>
  complement.byComposition
    ? 'Pela composição'
    : complement.unitPrice === null
      ? 'Sem preço'
      : `${formatCurrencyToBrl(complement.unitPrice)} por ${unitShort(chargeOf(complement))}`

export type ComplementForm = {
  id?: string
  name: string
  // A etapa de produção; NO_STAGE quando não passa pela produção
  stage: string
  // A forma de cobrar escolhida na tela: a unidade, ou "Perímetro"
  unitKind: string
  price: string
  followsItem: boolean
}

// O complemento que não vai à produção: um pedágio, uma hospedagem
export const NO_STAGE = 'none'

export const toCents = (text: string) => {
  const value = Number(text.trim().replace(/\./g, '').replace(',', '.'))
  return text.trim() !== '' && Number.isFinite(value) && value >= 0
    ? Math.round(value * 100)
    : null
}

/** As etapas de produção da empresa: os setores produtivos ativos. */
export function useStageOptions() {
  const { data: sectors } = useSector()
  return [
    ...(sectors || [])
      .filter(
        (sector) =>
          sector.isActive &&
          (sector.kind === 'PRODUCTION' ||
            (sector as { isProductionStage?: boolean }).isProductionStage),
      )
      .map((sector) => ({ value: sector.id, label: sector.name })),
    { value: NO_STAGE, label: 'Não passa pela produção' },
  ]
}

export const formOf = (complement: Complement): ComplementForm => ({
  id: complement.id,
  name: complement.name,
  stage: complement.stageSectorId ?? NO_STAGE,
  unitKind: chargeOf(complement),
  price:
    complement.unitPrice === null
      ? ''
      : (complement.unitPrice / 100).toFixed(2).replace('.', ','),
  followsItem: complement.followsItem,
})

interface DialogProps {
  form: ComplementForm | null
  setForm: (form: ComplementForm | null) => void
  saving: boolean
  onSave: () => void
  stageOptions: { value: string; label: string }[]
  // Só o lado da venda: o nome fica de fora quando a ficha do processo já
  // cuida dele
  saleOnly?: boolean
  title?: string
  description?: string
  saveLabel?: string
}

export function ComplementFormDialog({
  form,
  setForm,
  saving,
  onSave,
  stageOptions,
  saleOnly = false,
  title,
  description,
  saveLabel,
}: DialogProps) {
  return (
    <Dialog open={!!form} onOpenChange={(open) => !open && setForm(null)}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>
            {title ?? (form?.id ? 'Editar processo' : 'Novo processo')}
          </DialogTitle>
          <DialogDescription>
            {description ??
              (form?.id
                ? 'A mudança vale para todos os produtos que oferecem este processo.'
                : 'Fica salvo para acrescentar também em outros produtos.')}
          </DialogDescription>
        </DialogHeader>
        {form && (
          <DialogBody className="space-y-4">
            {!saleOnly && (
              <div className="flex flex-col">
                <Label htmlFor="complement-name" className="mb-2" requiredMark>
                  Nome
                </Label>
                <Input
                  id="complement-name"
                  autoComplete="off"
                  placeholder="Ex.: Laminação fosca, Ilhós, Pedágio"
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                />
              </div>
            )}
            <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2">
              <SelectBasic
                name="complement-stage"
                label="Etapa de produção"
                labelSuffix={
                  <InfoHint title="Etapa de produção">
                    <p>
                      Escolha o setor que faz este processo. No pedido aprovado,
                      ele entra na produção desse setor.
                    </p>
                    <p>
                      Escolha Não passa pela produção quando é só uma cobrança,
                      como um pedágio ou uma hospedagem.
                    </p>
                  </InfoHint>
                }
                options={stageOptions}
                value={form.stage}
                onChange={(value) => setForm({ ...form, stage: String(value) })}
              />
              <SelectBasic
                name="complement-unit"
                label="Como cobra"
                options={UNITS.map(({ value, label }) => ({ value, label }))}
                value={form.unitKind}
                onChange={(value) =>
                  setForm({ ...form, unitKind: String(value) })
                }
              />
            </div>
            <PermissionGate permissions={COMPLEMENT_VALUES}>
              <div className="flex flex-col sm:w-1/2 sm:pr-2">
                <Label htmlFor="complement-price" className="mb-2" requiredMark>
                  {`Preço de venda por ${unitShort(form.unitKind)}`}
                </Label>
                <Input
                  id="complement-price"
                  inputMode="numeric"
                  placeholder="0,00"
                  startAdornment={<span className="text-sm">R$</span>}
                  value={form.price}
                  onChange={(event) =>
                    setForm({ ...form, price: typeBrl(event.target.value) })
                  }
                />
              </div>
            </PermissionGate>
            <div className="flex items-center justify-between gap-4 rounded-lg border border-gray-200 px-4 py-3">
              <div className="flex items-center gap-1.5">
                <p className="text-sm font-medium">
                  Usar a medida e a quantidade do item
                </p>
                <InfoHint title="Medida e quantidade do item">
                  <p>
                    Ligado, o processo entra com a mesma medida e a mesma
                    quantidade do item em que foi acrescentado.
                  </p>
                  <p>
                    Desligue quando o vendedor informa a quantidade no pedido,
                    como num pedágio ou numa diária.
                  </p>
                </InfoHint>
              </div>
              <Switch
                checked={form.unitKind === PERIMETER || form.followsItem}
                disabled={form.unitKind === PERIMETER}
                onCheckedChange={(on) => setForm({ ...form, followsItem: on })}
                aria-label="Usar a medida e a quantidade do item"
              />
            </div>
            {form.unitKind === PERIMETER && (
              <p className="text-sm text-gray">
                O perímetro é o contorno do item: os quatro lados da medida
                vendida.
              </p>
            )}
          </DialogBody>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setForm(null)}>
            Cancelar
          </Button>
          <Button type="button" isLoading={saving} onClick={onSave}>
            {saveLabel ?? (form?.id ? 'Salvar processo' : 'Criar processo')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
