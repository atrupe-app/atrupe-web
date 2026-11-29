'use client'

// A folha do contrato de locação (LC-15, área 14). O contrato descreve a
// negociação (Maicol, 16/11/2026): as partes, o bem com os dados do ponto, o
// período, os itens, os valores e a forma de pagamento com as parcelas e os
// vencimentos, e depois as cláusulas do modelo da empresa. Com "Só a
// locação" (Maicol, 28/11/2026), saem os outros itens e cada parcela mostra
// a parte da locação, na proporção do valor: a ordem de serviço continua
// uma só. O cabeçalho é o do orçamento: faixa cinza, logo, dados e contatos.
// Contrato não se traduz.

import { formatCurrencyToBrl, maskCpfCnpj } from '@/lib/utils'
import type { ContractModel } from '@/actions/rental'

type Address = {
  street?: string | null
  number?: string | null
  complement?: string | null
  neighborhood?: string | null
  city?: string | null
  state?: string | null
} | null

export type ContractItem = {
  id: string
  description?: string | null
  finalValue?: number | null
  totalValue?: number | null
  product?: { name?: string | null; quantity?: number | null } | null
  variation?: { name: string } | null
  rental?: {
    start: string | null
    end: string | null
    days: number | null
    spot: {
      address: string
      face: string
      lit: boolean
      artSize: string
    } | null
  } | null
}

export type ContractData = {
  company: {
    name?: string | null
    cnpj?: string | null
    email?: string | null
    phone?: string | null
    siteUrl?: string | null
    logo?: string | null
    address: Address
  }
  client: {
    name?: string | null
    document?: { type: string; value?: string | null } | null
    address: Address
  } | null
  quotation: { number?: number | string | null; seriesCode?: string | null }
  quotationItems: ContractItem[]
  payment: {
    condition?: string | null
    installments: {
      dueDate: string
      value: number
      paymentMethod?: string | null
    }[]
    downPayment: {
      amount: number
      dueDate?: string | null
      paymentCondition?: { name?: string | null } | null
    } | null
  } | null
  total: { finalTotal: number }
  delivery?: { freightPrice?: number | null } | null
}

const day = (value?: string | null) => {
  if (!value) return '-'
  const [year, month, date] = value.slice(0, 10).split('-')
  return `${date}/${month}/${year}`
}

const addressOf = (address: Address) =>
  address
    ? [
        [address.street, address.number].filter(Boolean).join(', '),
        address.complement,
        address.neighborhood,
        [address.city, address.state].filter(Boolean).join('/'),
      ]
        .filter(Boolean)
        .join(' - ')
    : ''

const valueOf = (item: ContractItem) => item.finalValue ?? item.totalValue ?? 0

const nameOf = (item: ContractItem) =>
  item.description || item.product?.name || 'Item'

function Row({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="grid grid-cols-[150px_1fr] gap-2 border-b border-gray-200 py-1.5 last:border-b-0">
      <span className="text-gray-500">{label}</span>
      <span className="text-gray-900">{children}</span>
    </div>
  )
}

export function ContractSheet({
  data,
  model,
  rentalOnly,
  number,
}: {
  data: ContractData
  model: ContractModel | undefined
  // Só a locação: os outros itens ficam na ordem de serviço
  rentalOnly: boolean
  number: string
}) {
  const { company, client } = data
  // Só o formato esperado: um corpo de outro formato não derruba a folha
  const items = Array.isArray(data.quotationItems) ? data.quotationItems : []
  const rentals = items.filter((item) => item.rental)
  const others = items.filter((item) => !item.rental)
  const shown = rentalOnly ? rentals : items

  const itemsCents = items.reduce((sum, item) => sum + valueOf(item), 0)
  const rentalCents = rentals.reduce((sum, item) => sum + valueOf(item), 0)
  // O que o cliente paga: os itens com o desconto geral, o frete e a comissão
  const orderCents =
    (data.total?.finalTotal ?? itemsCents) + (data.delivery?.freightPrice ?? 0)
  // No contrato só da locação, a parte da locação no total, na proporção
  const share = rentalOnly && itemsCents > 0 ? rentalCents / itemsCents : 1
  const totalCents = Math.round(orderCents * share)

  const down = data.payment?.downPayment
  const rows = [
    ...(down && down.amount > 0
      ? [
          {
            label: 'Entrada',
            method: down.paymentCondition?.name || data.payment?.condition,
            due: down.dueDate,
            cents: down.amount,
          },
        ]
      : []),
    ...(data.payment?.installments ?? []).map((installment, index, list) => ({
      label: `${index + 1} de ${list.length}`,
      method: installment.paymentMethod || data.payment?.condition,
      due: installment.dueDate,
      cents: installment.value,
    })),
  ]
  // Com todos os itens, as parcelas saem como estão no orçamento. Só a
  // locação: a parte de cada parcela, e a última leva a sobra, para a soma
  // fechar com o total do contrato
  let left = totalCents
  const payments =
    share === 1
      ? rows
      : rows.map((row, index) => {
          const cents =
            index === rows.length - 1 ? left : Math.round(row.cents * share)
          left -= cents
          return { ...row, cents }
        })

  const city = [company.address?.city, company.address?.state]
    .filter(Boolean)
    .join('/')
  const today = new Date().toLocaleDateString('pt-BR')
  const clientDocument = client?.document?.value
    ? `${client.document.type} ${maskCpfCnpj(client.document.value)}`
    : ''

  return (
    <div
      id="contrato-de-locacao"
      className="mx-auto max-w-[760px] space-y-5 bg-white p-10 text-sm leading-relaxed text-gray-800 shadow-sm print:max-w-none print:shadow-none"
    >
      <div className="-mx-10 -mt-10 flex min-h-[76px] items-center justify-between gap-4 bg-[#F2F4F7] px-[30px] py-2.5">
        <div className="w-[35%]">
          {company.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={company.logo}
              alt="Logo da empresa"
              className="h-14 w-20 object-contain"
            />
          ) : null}
        </div>
        <div className="flex w-1/2 flex-col gap-0.5 text-xs leading-tight text-gray-800">
          <p className="font-semibold">{company.name}</p>
          <p>{maskCpfCnpj(company.cnpj)}</p>
          <p>{addressOf(company.address)}</p>
        </div>
        <div className="flex w-1/4 flex-col items-end gap-0.5 text-xs text-gray-800">
          <p>{company.siteUrl}</p>
          <p>{company.phone}</p>
          <p>{company.email}</p>
        </div>
      </div>

      <h2 className="text-center text-base font-semibold tracking-wide text-gray-900">
        CONTRATO DE LOCAÇÃO Nº {number}
      </h2>

      <p>
        <span className="font-semibold">LOCADORA:</span> {company.name}
        {company.cnpj ? `, CNPJ ${maskCpfCnpj(company.cnpj)}` : ''}
        {addressOf(company.address)
          ? `, com sede em ${addressOf(company.address)}`
          : ''}
        .
      </p>
      <p>
        <span className="font-semibold">LOCATÁRIA:</span>{' '}
        {client?.name || 'Cliente não informado'}
        {clientDocument ? `, ${clientDocument}` : ''}
        {addressOf(client?.address ?? null)
          ? `, com endereço em ${addressOf(client?.address ?? null)}`
          : ''}
        .
      </p>

      {rentals.map((item) => (
        <div key={item.id} className="rounded border border-gray-300 px-4 py-2">
          <Row label="Bem locado">
            {(item.product?.quantity ?? 1) > 1
              ? `${item.product?.quantity} × `
              : ''}
            {nameOf(item)}
          </Row>
          {item.rental?.spot?.address ? (
            <Row label="Endereço do ponto">{item.rental.spot.address}</Row>
          ) : null}
          {item.rental?.spot?.face ? (
            <Row label="Face">
              {item.rental.spot.face} ·{' '}
              {item.rental.spot.lit ? 'iluminado' : 'sem iluminação'}
            </Row>
          ) : null}
          {item.rental?.spot?.artSize ? (
            <Row label="Medida da arte">{item.rental.spot.artSize}</Row>
          ) : null}
          <Row label="Período">
            {item.rental?.start && item.rental?.end
              ? `${item.variation?.name ? `${item.variation.name}: ` : ''}${day(item.rental.start)} a ${day(item.rental.end)} (${item.rental.days} ${item.rental.days === 1 ? 'dia' : 'dias'})`
              : 'Sem datas no orçamento'}
          </Row>
        </div>
      ))}

      <div className="space-y-1">
        <p className="font-semibold text-gray-900">
          {rentalOnly ? 'Itens do contrato' : 'Itens da negociação'}
        </p>
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-gray-300 text-gray-500">
              <th className="py-1 font-medium">Item</th>
              <th className="py-1 font-medium">Período</th>
              <th className="py-1 text-right font-medium">Valor</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((item) => (
              <tr key={item.id} className="border-b border-gray-200">
                <td className="py-1">
                  {item.rental ? 'Locação: ' : ''}
                  {(item.product?.quantity ?? 1) > 1
                    ? `${item.product?.quantity} × `
                    : ''}
                  {nameOf(item)}
                </td>
                <td className="py-1">
                  {item.rental?.start && item.rental?.end
                    ? `${day(item.rental.start)} a ${day(item.rental.end)}`
                    : '-'}
                </td>
                <td className="py-1 text-right">
                  {formatCurrencyToBrl(valueOf(item))}
                </td>
              </tr>
            ))}
            <tr className="font-semibold text-gray-900">
              <td className="py-1" colSpan={2}>
                Total
              </td>
              <td className="py-1 text-right">
                {formatCurrencyToBrl(totalCents)}
              </td>
            </tr>
          </tbody>
        </table>
        {rentalOnly && others.length > 0 ? (
          <p className="text-xs text-gray-500">
            Os demais itens desta venda estão na ordem de serviço nº {number} e
            não fazem parte deste contrato. As parcelas abaixo mostram a parte
            da locação em cada vencimento.
          </p>
        ) : null}
      </div>

      {payments.length > 0 ? (
        <div className="space-y-1">
          <p className="font-semibold text-gray-900">Forma de pagamento</p>
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-gray-300 text-gray-500">
                <th className="py-1 font-medium">Parcela</th>
                <th className="py-1 font-medium">Forma</th>
                <th className="py-1 font-medium">Vencimento</th>
                <th className="py-1 text-right font-medium">Valor</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((payment, index) => (
                <tr key={index} className="border-b border-gray-200">
                  <td className="py-1">{payment.label}</td>
                  <td className="py-1">{payment.method || '-'}</td>
                  <td className="py-1">{day(payment.due)}</td>
                  <td className="py-1 text-right">
                    {formatCurrencyToBrl(payment.cents)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      <div className="space-y-3">
        {(model?.clauses ?? []).map((clause, index) => (
          <p key={index}>
            <span className="font-semibold">
              Cláusula {index + 1}ª - {clause.title}.
            </span>{' '}
            {clause.text}
          </p>
        ))}
      </div>

      <p>
        {city ? `${city}, ` : ''}
        {today}.
      </p>

      <div className="grid grid-cols-2 gap-10 pt-10 text-center text-xs">
        <div className="border-t border-gray-400 pt-2">
          <p className="font-semibold">{company.name}</p>
          <p className="text-gray-500">LOCADORA</p>
        </div>
        <div className="border-t border-gray-400 pt-2">
          <p className="font-semibold">{client?.name}</p>
          <p className="text-gray-500">LOCATÁRIA</p>
        </div>
      </div>
    </div>
  )
}
