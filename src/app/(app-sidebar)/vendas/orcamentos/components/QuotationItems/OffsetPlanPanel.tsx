'use client'

// O trabalho offset no item do orçamento (área 8 §3.11.1 e §3.11.2; Maicol,
// 28/11/2026). O vendedor informa as cores da frente e do verso; o cálculo
// testa as máquinas offset que aceitam o papel e fica com a de menor custo
// (OF-5), mostrando a folha de máquina, as peças por folha, as chapas
// (OF-1), as folhas de acerto (OF-3), o tira e retira (OF-6) e as folhas
// inteiras a comprar (OF-2). Só no produto do tipo Offset, com a Gráfica
// offset ligada em O que a empresa faz. As cores vão no `printSpec` do item.

import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery, keepPreviousData } from '@tanstack/react-query'

import { InfoHint } from '@/components/common/InfoHint'
import { Button } from '@/components/ui/button'
import { SelectBasic } from '@/components/common/form/FormSelect'
import { Switch } from '@/components/ui/switch'
import { getOffsetPlan, type OffsetResult } from '@/actions/offset'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { formatCurrencyToBrl } from '@/lib/utils'

export type OffsetSpec = {
  frontColors: number
  backColors: number
  workAndTurn: 'AUTO' | 'NO'
}

interface Props {
  productId?: string
  variationId: string | null
  // O tamanho final da peça, em mm, e a tiragem
  width: number
  height: number
  quantity: number
  // A sangria por lado ajustada neste item; sem ela, vale a do produto
  bleedMm?: number | null
  initialSpec?: Partial<OffsetSpec> | null
  onChange: (spec: OffsetSpec) => void
  // O preço sugerido da máquina escolhida entra sozinho no item (Maicol,
  // 28/11/2026): vai o total e a tiragem em que ele foi calculado
  onSuggestedPrice?: (totalCents: number, quantity: number) => void
  // Na edição, o preço gravado fica: o sugerido vira um botão
  keepSavedPrice?: boolean
  // O valor por unidade que está no item agora: o vendedor que digitou o
  // preço não o perde para o sugerido
  currentUnitCents?: number
}

const COLORS = [
  { value: '4x4', front: 4, back: 4 },
  { value: '4x0', front: 4, back: 0 },
  { value: '4x1', front: 4, back: 1 },
  { value: '2x2', front: 2, back: 2 },
  { value: '2x0', front: 2, back: 0 },
  { value: '1x1', front: 1, back: 1 },
  { value: '1x0', front: 1, back: 0 },
]

const int = (value: number) => value.toLocaleString('pt-BR')
const cm = (mm: number) =>
  (mm / 10).toLocaleString('pt-BR', { maximumFractionDigits: 1 })

function Row({ result, chosen }: { result: OffsetResult; chosen: boolean }) {
  return (
    <li className="space-y-1 py-2 text-sm">
      <p className="font-medium text-gray-900">
        {result.machineName}
        {chosen ? <span className="text-brand-700"> · escolhida</span> : null}
        {typeof result.costs?.totalCents === 'number' ? (
          <span className="float-right tabular-nums">
            {formatCurrencyToBrl(result.costs.totalCents)}
          </span>
        ) : null}
      </p>
      {chosen && typeof result.suggestedCents === 'number' ? (
        <p className="text-xs text-gray-800">
          Preço sugerido:{' '}
          <span className="font-medium">
            {formatCurrencyToBrl(result.suggestedCents)}
          </span>{' '}
          (o custo com o markup da Precificação)
        </p>
      ) : null}
      <p className="text-xs text-gray-700">
        {result.piecesPerSheet} peças por folha de {cm(result.sheet.short)} ×{' '}
        {cm(result.sheet.long)} cm · {int(result.machineSheets)} folhas de
        máquina ({int(result.makereadySheets)} de acerto) ·{' '}
        {int(result.fullSheets)} folhas inteiras · {result.plates} chapas
        {result.workAndTurn ? ' · tira e retira' : ''}
      </p>
    </li>
  )
}

export function OffsetPlanPanel({
  productId,
  variationId,
  width,
  height,
  quantity,
  bleedMm,
  initialSpec,
  onChange,
  onSuggestedPrice,
  keepSavedPrice,
  currentUnitCents,
}: Props) {
  const [front, setFront] = useState(initialSpec?.frontColors ?? 4)
  const [back, setBack] = useState(initialSpec?.backColors ?? 4)
  const [turn, setTurn] = useState<'AUTO' | 'NO'>(
    initialSpec?.workAndTurn ?? 'AUTO',
  )
  // O item novo grava as cores do cálculo já na abertura: o preço sai em
  // 4x4 e a O.S. precisa saber disso. Na edição, vai o que o vendedor mudar
  const [touched, setTouched] = useState(!initialSpec)

  // Só vai o que o vendedor mudou
  useEffect(() => {
    if (touched) {
      onChange({ frontColors: front, backColors: back, workAndTurn: turn })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [front, back, turn, touched])

  const body = useDebouncedValue(
    useMemo(
      () => ({
        variationId,
        width,
        height,
        quantity,
        frontColors: front,
        backColors: back,
        workAndTurn: turn,
        // A sangria ajustada só neste item vale também no preço (13/12/2026)
        ...(typeof bleedMm === 'number' ? { bleedMm } : {}),
      }),
      [variationId, width, height, quantity, front, back, turn, bleedMm],
    ),
    400,
  )
  const { data: res, isPlaceholderData } = useQuery({
    enabled: !!productId && quantity > 0,
    placeholderData: keepPreviousData,
    // Voltar à janela não troca o preço do item
    refetchOnWindowFocus: false,
    queryKey: ['offset-plan', productId, body],
    queryFn: () => getOffsetPlan(productId as string, body),
  })
  const plan = res?.data
  const suggested = plan?.viable?.[0]?.suggestedCents
  const paperMissing = plan?.paperCostMissing === true
  // O preço entra sozinho até o vendedor digitar o dele; na edição, o
  // gravado fica e o sugerido vira um botão
  const [manual, setManual] = useState(!!keepSavedPrice)
  const lastApplied = useRef<number | null>(null)
  useEffect(() => {
    if (
      lastApplied.current !== null &&
      typeof currentUnitCents === 'number' &&
      Math.abs(currentUnitCents - lastApplied.current) > 0.5
    ) {
      setManual(true)
    }
  }, [currentUnitCents])
  const apply = () => {
    if (typeof suggested !== 'number' || !(body.quantity > 0)) return
    onSuggestedPrice?.(suggested, body.quantity)
    lastApplied.current = suggested / body.quantity
  }
  useEffect(() => {
    if (isPlaceholderData || typeof suggested !== 'number' || suggested <= 0)
      return
    // Sem o custo do papel, o sugerido sai baixo: só pelo botão
    if (manual || paperMissing) return
    apply()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [suggested, isPlaceholderData])
  // Sem a offset ligada ou sem o recurso no plano, o painel não aparece
  if (res && !res.success) return null
  const current =
    COLORS.find((item) => item.front === front && item.back === back)?.value ??
    '4x4'

  return (
    <div className="w-full space-y-3 rounded-xl border border-gray-200 p-4">
      <div className="flex items-center gap-1.5">
        <p className="type-card-title">Impressão offset</p>
        <InfoHint title="Impressão offset">
          <p>
            Informe as cores da frente e do verso. O sistema testa as máquinas
            offset que aceitam o papel e fica com a de menor custo.
          </p>
          <p>
            Cada cor de cada lado é uma chapa. No tira e retira, frente e verso
            usam o mesmo jogo de chapas.
          </p>
          <p>
            O preço sugerido entra sozinho no valor do item até você digitar
            outro valor. Depois disso, use o botão para trazer o sugerido.
          </p>
        </InfoHint>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <SelectBasic
          name="offset-colors"
          label="Cores (frente × verso)"
          className="w-[200px]"
          value={current}
          options={COLORS.map((item) => ({
            value: item.value,
            label: item.value,
          }))}
          onChange={(value) => {
            const next = COLORS.find((item) => item.value === value)
            if (!next) return
            setFront(next.front)
            setBack(next.back)
            setTouched(true)
          }}
        />
        {back > 0 && front === back && (
          <label className="flex items-center gap-2 pb-2 text-sm text-gray-800">
            <Switch
              checked={turn === 'AUTO'}
              onCheckedChange={(checked) => {
                setTurn(checked ? 'AUTO' : 'NO')
                setTouched(true)
              }}
            />
            Usar tira e retira quando a máquina aceita
          </label>
        )}
      </div>

      {plan?.warnings?.length ? (
        <ul className="list-disc space-y-1 pl-5 text-sm text-warning-700">
          {plan.warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      ) : null}

      {plan?.viable?.length ? (
        <>
          <p className="text-xs text-gray">
            {plan.paper ? `${plan.paper} · ` : ''}sangria de {plan.bleedMm} mm
            por lado
          </p>
          <ul className="divide-y divide-gray-100">
            {plan.viable.map((result, index) => (
              <Row
                key={result.machineId}
                result={result}
                chosen={index === 0}
              />
            ))}
          </ul>
          {(manual || paperMissing) &&
          typeof suggested === 'number' &&
          suggested > 0 ? (
            <Button type="button" variant="neutralOutline" onClick={apply}>
              Usar o preço sugerido ({formatCurrencyToBrl(suggested)})
            </Button>
          ) : null}
        </>
      ) : null}

      {plan?.unfit?.length ? (
        <p className="text-xs text-gray">
          Não aceitam este papel ou esta peça:{' '}
          {plan.unfit.map((machine) => machine.name).join(', ')}.
        </p>
      ) : null}
    </div>
  )
}
