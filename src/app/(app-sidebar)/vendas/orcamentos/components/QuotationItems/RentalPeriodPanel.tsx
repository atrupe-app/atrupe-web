'use client'

// A locação no item do orçamento (área 14, LITE; 28/11/2026). O vendedor
// informa o início; o fim sai dos dias do período (o da variação ou o do
// produto). Cada item é um período: para um tempo maior, outra linha com o
// início seguinte ou uma variação maior. O bem único não aluga o mesmo
// período duas vezes: a reserva começa quando o orçamento vai para
// Aguardando (LC-8), e o conflito já aparece aqui, na digitação. A locação
// de mais de 30 dias pode ser cobrada todo mês (LC-12).

import { useEffect, useMemo, useState } from 'react'
import { useQuery, keepPreviousData } from '@tanstack/react-query'

import { InfoHint } from '@/components/common/InfoHint'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'

import {
  getRentalAvailability,
  type RentalItem,
  type RentalReservation,
} from '@/actions/rental'

export type RentalChange = {
  rentalStart: string | null
  rentalMonthly: boolean
}

interface Props {
  productId?: string
  variationId: string | null
  // O item já gravado: sai da conta da reserva
  itemId?: string
  initial?: RentalItem | null
  onChange: (rental: RentalChange) => void
}

// As datas da locação são dias inteiros, gravados em UTC
const toInput = (value?: string | null) => (value ? value.slice(0, 10) : '')

const formatDay = (value?: string | null) => {
  if (!value) return '-'
  const [year, month, day] = value.slice(0, 10).split('-')
  return `${day}/${month}/${year}`
}

const addDays = (value: string, days: number) => {
  const date = new Date(`${value.slice(0, 10)}T00:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString()
}

// Uma parcela a cada 30 dias de locação, com vencimento no início do trecho
const installmentsOf = (start: string, days: number) => {
  const list: { from: string; to: string }[] = []
  for (let offset = 0; offset < days; offset += 30) {
    const block = Math.min(30, days - offset)
    const from = addDays(start, offset)
    list.push({ from, to: addDays(from, block - 1) })
  }
  return list
}

function ReservationLine({ item }: { item: RentalReservation }) {
  return (
    <li>
      {formatDay(item.start)} a {formatDay(item.end)}
      {item.quantity > 1 ? ` · ${item.quantity} un.` : ''} · orçamento{' '}
      {item.quotationNumber ?? '-'}
      {item.client ? ` · ${item.client}` : ''} ·{' '}
      {item.confirmed
        ? 'aprovado'
        : item.validUntil
          ? `aguardando, reserva até ${formatDay(item.validUntil)}`
          : 'aguardando'}
    </li>
  )
}

export function RentalPeriodPanel({
  productId,
  variationId,
  itemId,
  initial,
  onChange,
}: Props) {
  const [start, setStart] = useState(toInput(initial?.start))
  const [monthly, setMonthly] = useState(!!initial?.monthly)
  const [touched, setTouched] = useState(false)

  const body = useMemo(
    () => ({ start: start || null, variationId, itemId: itemId ?? null }),
    [start, variationId, itemId],
  )
  const { data: res } = useQuery({
    enabled: !!productId,
    placeholderData: keepPreviousData,
    queryKey: ['rental-availability', productId, body],
    queryFn: () => getRentalAvailability(productId as string, body),
  })
  const info = res?.data

  // Só vai o que o vendedor mudou
  useEffect(() => {
    if (!touched) return
    onChange({
      rentalStart: start || null,
      rentalMonthly: monthly && !!info?.monthlyAllowed,
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start, monthly, touched, info?.monthlyAllowed])

  if (!info?.isRental) return null

  const installments =
    monthly && info.monthlyAllowed && start
      ? installmentsOf(start, info.days)
      : []

  return (
    <div className="w-full space-y-3 rounded-xl border border-gray-200 p-4">
      <div className="flex items-center gap-1.5">
        <p className="type-card-title">Período da locação</p>
        <InfoHint title="Período da locação">
          <p>
            Informe o início. O fim sai dos dias do período: a bissemana que
            começa em 01/12 vai até 14/12.
          </p>
          <p>
            Cada item é um período. Para um tempo maior, acrescente outro item
            com o início seguinte ou escolha um período maior.
          </p>
          <p>
            O bem fica reservado quando o orçamento vai para Aguardando, até a
            proposta vencer. Aprovado, a reserva fica confirmada.
          </p>
        </InfoHint>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="rental-start" className="text-sm font-medium">
            Início
          </label>
          <Input
            id="rental-start"
            type="date"
            value={start}
            onChange={(event) => {
              setStart(event.target.value)
              setTouched(true)
            }}
          />
        </div>
        <p className="pb-2 text-sm text-gray-700">
          {info.days} {info.days === 1 ? 'dia' : 'dias'}
          {info.end ? (
            <>
              {' '}
              · termina em{' '}
              <span className="font-medium">{formatDay(info.end)}</span>
            </>
          ) : null}
        </p>
      </div>

      {info.spot?.address ? (
        <p className="text-xs text-gray">
          {info.spot.address}
          {info.spot.face ? ` · ${info.spot.face}` : ''}
          {info.spot.artSize ? ` · arte ${info.spot.artSize}` : ''}
        </p>
      ) : null}

      {info.conflicts.length > 0 ? (
        <div
          role="alert"
          className="space-y-1 rounded-lg border border-error-200 bg-error-50 p-3 text-sm text-error-700"
        >
          <p className="font-medium">O período já está reservado</p>
          <ul className="list-disc pl-5">
            {info.conflicts.map((item) => (
              <ReservationLine key={item.id} item={item} />
            ))}
          </ul>
          <p>
            Escolha outro início. Com este período, o orçamento não é concluído
            nem aprovado.
          </p>
        </div>
      ) : info.single && start ? (
        <p className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm text-gray-700">
          O período está livre. A reserva começa quando o orçamento vai para
          Aguardando.
        </p>
      ) : null}

      {info.monthlyAllowed ? (
        <div className="space-y-2">
          <div className="flex items-start gap-3">
            <Switch
              id="rental-monthly"
              checked={monthly}
              onCheckedChange={(value) => {
                setMonthly(value)
                setTouched(true)
              }}
            />
            <div>
              <label htmlFor="rental-monthly" className="text-sm font-medium">
                Cobrar todo mês enquanto a locação durar
              </label>
              <p className="text-xs text-gray">
                Uma parcela a cada 30 dias de locação, com vencimento no início
                de cada trecho. Encerrar o contrato antes cancela as parcelas
                que ainda não venceram.
              </p>
            </div>
          </div>
          {installments.length > 0 ? (
            <ul className="space-y-0.5 text-sm text-gray-700">
              {installments.map((installment, index) => (
                <li key={installment.from}>
                  Parcela {index + 1} de {installments.length}:{' '}
                  {formatDay(installment.from)} a {formatDay(installment.to)},
                  vence em {formatDay(installment.from)}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {!info.single && info.reservations.length > 0 ? (
        <div className="space-y-1 text-sm text-gray-700">
          <p className="font-medium">O que já foi locado deste produto</p>
          <ul className="list-disc pl-5">
            {info.reservations.map((item) => (
              <ReservationLine key={item.id} item={item} />
            ))}
          </ul>
          <p className="text-xs text-gray">
            Este produto aceita várias locações no mesmo período: confira o
            saldo antes de vender.
          </p>
        </div>
      ) : null}
    </div>
  )
}
