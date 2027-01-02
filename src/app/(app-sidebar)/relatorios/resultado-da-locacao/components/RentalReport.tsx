'use client'

// O resultado da locação por painel (área 14; Maicol, 01/01/2027): o
// recebido vem do financeiro, nas datas das parcelas, e o custo vem do
// cadastro do patrimônio e da composição do que foi alugado. Do que mais deixa ao que menos deixa; a linha abre
// com os custos do painel e as locações recebidas, como no Resultado por
// setor.

// React / Next
import { Fragment, useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'

// UI
import {
  Table,
  TableRow,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
} from '@/components/ui/table'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Icon, ICON_SIZE } from '@/components/ui/icon'
import { Skeleton } from '@/components/ui/skeleton'
import { TooltipProvider } from '@/components/ui/tooltip'

// Components
import { ActionButton } from '@/components/common/ActionButton'
import { Topbar } from '@/components/common/Topbar'
import { FiltersBar } from '../../resultado-por-setor/components/FiltersBar'

// Actions
import { getRentalResults, type RentalResultRow } from '@/actions/rental'

// Types
import type { SearchParamsType } from '@/types/coreTypes'

// Hooks / Store / Consts
import { cn, formatCurrencyToBrl } from '@/lib/utils'
import { periodFiltersOf } from '../../resultado-por-setor/period'

// Icons
import {
  IconChartBar,
  IconChevronDown,
  IconChevronRight,
  IconCoin,
  IconPhoto,
  IconReceiptDollar,
} from '@tabler/icons-react'

// A data vem sem hora, em UTC: lida no fuso do navegador, voltaria um dia
const dayOf = (value: string | null) =>
  value ? new Date(value).toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : '-'

const resultColor = (value: number) =>
  value < 0 ? 'text-error-700' : 'text-success-700'

// A foto do patrimônio, na miniatura 4:3 das outras listas; sem foto, o
// quadro vazio do item do orçamento, para os nomes ficarem alinhados
function PanelPhoto({ row }: { row: RentalResultRow }) {
  return row.imageUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={row.imageUrl}
      alt={row.name}
      className="aspect-[4/3] w-12 shrink-0 rounded-md border border-gray-200 object-cover"
    />
  ) : (
    <span
      aria-hidden
      className="grid aspect-[4/3] w-12 shrink-0 place-items-center rounded-md border border-gray-200 bg-gray-50 text-gray-300"
    >
      <IconPhoto size={ICON_SIZE.sm} />
    </span>
  )
}

// Os dias alugados no período, com a barra; a cor de atenção é a do painel
// que ficou abaixo da ocupação de referência do patrimônio
function Occupancy({ row, days }: { row: RentalResultRow; days: number }) {
  const below =
    row.referenceDays !== null && row.occupiedDays < row.referenceDays
  return (
    <div className="w-28 space-y-1">
      <span className="whitespace-nowrap text-sm text-gray-900">
        {row.occupiedDays} de {days} dias
      </span>
      <div className="h-2 overflow-hidden rounded-full bg-gray-200">
        <div
          className={cn(
            'h-full rounded-full',
            below ? 'bg-warning-400' : 'bg-success-500',
          )}
          style={{ width: `${days ? (row.occupiedDays / days) * 100 : 0}%` }}
        />
      </div>
      {row.referenceDays !== null && (
        <span className="block whitespace-nowrap text-xs text-gray">
          referência: {row.referenceDays}
        </span>
      )}
    </div>
  )
}

// De onde vem o custo do painel e o que foi recebido dele
function Details({ row }: { row: RentalResultRow }) {
  return (
    <div className="grid gap-x-10 gap-y-4 py-1 lg:grid-cols-2">
      <table className="w-full self-start text-sm">
        <thead>
          <tr className="text-left text-gray">
            <th className="py-1 font-normal">Custos do painel</th>
            <th className="whitespace-nowrap py-1 pl-3 text-right font-normal">
              Por mês
            </th>
            <th className="whitespace-nowrap py-1 pl-3 text-right font-normal">
              No período
            </th>
          </tr>
        </thead>
        <tbody>
          {row.costs.map((cost) => (
            <tr key={cost.id}>
              <td className="py-1 text-gray-900">{cost.name}</td>
              <td className="whitespace-nowrap py-1 pl-3 text-right align-top">
                {formatCurrencyToBrl(cost.monthly)}
              </td>
              <td className="whitespace-nowrap py-1 pl-3 text-right align-top font-medium">
                {formatCurrencyToBrl(cost.value)}
              </td>
            </tr>
          ))}
          {!row.costs.length && (
            <tr>
              <td colSpan={3} className="py-1 text-gray">
                Nenhum custo no patrimônio.
              </td>
            </tr>
          )}
          {row.otherCost > 0 && (
            <tr>
              <td className="py-1 text-gray-900">
                Material, mão de obra e máquinas das locações
              </td>
              <td className="whitespace-nowrap py-1 pl-3 text-right align-top">
                -
              </td>
              <td className="whitespace-nowrap py-1 pl-3 text-right align-top font-medium">
                {formatCurrencyToBrl(row.otherCost)}
              </td>
            </tr>
          )}
          {row.assetId && (
            <tr>
              <td colSpan={3} className="pt-2">
                <Link
                  href={`/configuracoes/empresa-e-sistema/patrimonios/${row.assetId}`}
                  className="text-gray-700 underline"
                >
                  Abrir o patrimônio
                </Link>
              </td>
            </tr>
          )}
        </tbody>
      </table>
      <table className="w-full self-start text-sm">
        <thead>
          <tr className="text-left text-gray">
            <th className="py-1 font-normal">Locações recebidas</th>
            <th className="py-1 text-right font-normal">Recebido</th>
          </tr>
        </thead>
        <tbody>
          {row.receipts.map((receipt) => (
            <tr key={receipt.id}>
              <td className="py-1 pr-2 text-gray-900">
                {receipt.quotationNumber}
                {receipt.client ? ` · ${receipt.client}` : ''}
                <span className="block text-xs text-gray">
                  {dayOf(receipt.start)} a {dayOf(receipt.end)}
                </span>
              </td>
              <td className="whitespace-nowrap py-1 text-right align-top font-medium">
                {formatCurrencyToBrl(receipt.received)}
              </td>
            </tr>
          ))}
          {!row.receipts.length && (
            <tr>
              <td colSpan={2} className="py-1 text-gray">
                Nada recebido no período.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

export function RentalReport({ searchParams }: SearchParamsType) {
  const [expanded, setExpanded] = useState<string[]>([])
  const filters = periodFiltersOf(searchParams)
  const { data: res, isLoading } = useQuery({
    queryKey: ['rental-results', filters],
    queryFn: () => getRentalResults(filters),
  })
  const data = res?.data
  const toggle = (id: string) =>
    setExpanded((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    )

  const cards = data
    ? [
        { icon: IconCoin, label: 'Recebido', value: data.total.received },
        { icon: IconReceiptDollar, label: 'Custo', value: data.total.cost },
        {
          icon: IconChartBar,
          label: 'Resultado',
          value: data.total.result,
          color: resultColor(data.total.result),
        },
      ]
    : []

  return (
    <div className="space-y-4">
      <Topbar title="Resultado da locação" />
      <FiltersBar searchParams={searchParams} />

      {isLoading && (
        <Card className="space-y-3 p-6">
          <Skeleton className="h-5 w-72" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
        </Card>
      )}

      {!isLoading && !data && (
        <Card className="p-6 text-sm text-gray-700">
          {res?.message || 'Não foi possível carregar o resultado da locação.'}
        </Card>
      )}

      {data && (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {cards.map((card) => (
              <Card
                key={card.label}
                className="flex items-center gap-3 rounded-xl p-6"
              >
                <Icon icon={card.icon} size="md" className="text-gray-600" />
                <div className="flex min-w-0 flex-col">
                  <span className="type-kpi-label">{card.label}</span>
                  <span className={cn('type-kpi-value', card.color)}>
                    {formatCurrencyToBrl(card.value)}
                  </span>
                </div>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Resultado por painel ou equipamento</CardTitle>
            </CardHeader>
            <CardContent>
              {data.rows.length > 0 ? (
                <TooltipProvider>
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-gray-50">
                        <TableHead className="w-[5%]" />
                        <TableHead className="w-[27%]">
                          Painel ou equipamento
                        </TableHead>
                        <TableHead>Ocupação</TableHead>
                        <TableHead numeric>Recebido</TableHead>
                        <TableHead numeric>Custo</TableHead>
                        <TableHead numeric>Resultado</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.rows.map((row) => {
                        const isExpanded = expanded.includes(row.id)
                        return (
                          <Fragment key={row.id}>
                            <TableRow>
                              <TableCell>
                                <ActionButton
                                  Icon={
                                    isExpanded
                                      ? IconChevronDown
                                      : IconChevronRight
                                  }
                                  tooltip={
                                    isExpanded
                                      ? `Recolher ${row.name}`
                                      : `Detalhar ${row.name}`
                                  }
                                  onClick={() => toggle(row.id)}
                                />
                              </TableCell>
                              <TableCell className="font-medium">
                                <div className="flex items-center gap-3">
                                  <PanelPhoto row={row} />
                                  {row.name}
                                </div>
                              </TableCell>
                              <TableCell>
                                <Occupancy row={row} days={data.days} />
                              </TableCell>
                              <TableCell numeric>
                                {formatCurrencyToBrl(row.received)}
                              </TableCell>
                              <TableCell numeric>
                                {formatCurrencyToBrl(row.cost)}
                              </TableCell>
                              <TableCell
                                numeric
                                className={cn(
                                  'whitespace-nowrap font-semibold',
                                  resultColor(row.result),
                                )}
                              >
                                {formatCurrencyToBrl(row.result)}
                              </TableCell>
                            </TableRow>
                            {isExpanded && (
                              <TableRow className="bg-gray-50 hover:bg-gray-50">
                                <TableCell />
                                <TableCell colSpan={5}>
                                  <Details row={row} />
                                </TableCell>
                              </TableRow>
                            )}
                          </Fragment>
                        )
                      })}
                    </TableBody>
                  </Table>
                </TooltipProvider>
              ) : (
                <p className="px-6 pb-6 text-sm text-gray-700">
                  Nenhum painel ou equipamento de locação cadastrado. Cadastre-o
                  em Patrimônios e inclua-o na composição do produto de locação.
                </p>
              )}
              {/* O que ficou fora da conta, com o caminho para resolver */}
              {data.unlinked.length > 0 && (
                <p className="px-6 py-4 text-sm text-gray-700">
                  Sem painel na composição, fora deste resultado:{' '}
                  {data.unlinked.map((product, index) => (
                    <Fragment key={product.id}>
                      {index > 0 && ', '}
                      <Link
                        href={`/configuracoes/produtos/${product.id}/composicao`}
                        className="underline"
                      >
                        {product.name}
                      </Link>
                    </Fragment>
                  ))}
                  .
                </p>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
