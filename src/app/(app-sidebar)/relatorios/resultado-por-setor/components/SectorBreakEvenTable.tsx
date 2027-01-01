'use client'

// O custo e o ponto de equilíbrio de cada setor, no modelo do relatório de
// custos do legado (legado-vivasign-relatorios.md §1; Maicol, 01/01/2027):
// uma linha por setor com o custo próprio, o administrativo recebido com o
// percentual, o custo total e quanto o setor precisa vender para pagá-lo, ao
// lado do que vendeu no período em máquina e mão de obra (o material e o
// terceirizado saem à parte: são custo variável da venda e quase sempre dão
// resultado; o que nem sempre se paga é o equipamento e o custo do setor). Em dois blocos, como lá e como a aba "Por
// setor" da Base de custos: os produtivos, com o ponto, e os administrativos,
// cujo custo é o que os produtivos recebem. Só no plano com a Base de custos
// e para quem a vê: sem isso a API não responde e o quadro não aparece.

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
import { Skeleton } from '@/components/ui/skeleton'
import { TooltipProvider } from '@/components/ui/tooltip'

// Components
import { ActionButton } from '@/components/common/ActionButton'
import { BreakEvenBars } from '@/components/common/charts/BreakEvenBars'

// Actions
import { getSectorBreakEven } from '@/actions/sector-report'

// Types
import type { SearchParamsType } from '@/types/coreTypes'
import type { SectorBreakEvenData, SectorBreakEvenRow } from '../types'

// Hooks / Store / Consts
import { formatCurrencyToBrl } from '@/lib/utils'
import { formatPercent } from '@/i18n/format'
import { DEFAULT_LOCALE } from '@/i18n/config'
import { periodFiltersOf } from '../period'

// Icons
import { IconChevronDown, IconChevronRight } from '@tabler/icons-react'

// Sem custo mostra `-`; valor não calculado nunca vira R$ 0,00
const money = (value: number | null | undefined) =>
  value === null || value === undefined ? '-' : formatCurrencyToBrl(value)
const percentOf = (value: number) => formatPercent(value, DEFAULT_LOCALE, 1)

const sum = (
  rows: SectorBreakEvenRow[],
  pick: (row: SectorBreakEvenRow) => number | null | undefined,
) => rows.reduce((total, row) => total + (pick(row) ?? 0), 0)

function periodLabel(data: SectorBreakEvenData) {
  if (data.months === 1) return 'no mês'
  if (data.months) return `nos ${data.months} meses`
  return `nos ${data.days} dias`
}

// Quanto falta, ou por quanto o setor passou do ponto
function Missing({ row }: { row: SectorBreakEvenRow }) {
  const point = row.breakEven
  if (!point || point.status !== 'OK' || point.periodRequired === null) {
    return <span className="text-gray">-</span>
  }
  return (
    <>
      <span className={point.missing ? 'text-gray-900' : 'text-success-700'}>
        {point.missing
          ? formatCurrencyToBrl(point.missing)
          : `+ ${formatCurrencyToBrl(row.sold - point.periodRequired)}`}
      </span>
      <span className="block text-xs font-normal text-gray">
        {percentOf(point.reachedPercent ?? 0)} do necessário
      </span>
    </>
  )
}

export function SectorBreakEvenTable({ searchParams }: SearchParamsType) {
  const [expanded, setExpanded] = useState<string[]>([])
  const filters = periodFiltersOf(searchParams)
  const { data, isLoading } = useQuery({
    queryKey: ['sector-break-even', filters],
    queryFn: () => getSectorBreakEven(filters),
  })

  if (isLoading) {
    return (
      <Card className="space-y-3 p-6">
        <Skeleton className="h-5 w-72" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
      </Card>
    )
  }
  if (!data || !data.sectors.length) return null

  const productive = data.sectors.filter((row) => row.nature === 'PRODUCTIVE')
  const administrative = data.sectors.filter(
    (row) => row.nature === 'ADMINISTRATIVE',
  )
  const required = sum(productive, (row) => row.breakEven?.periodRequired)
  const sold = sum(productive, (row) => row.sold)
  const toggle = (id: string) =>
    setExpanded((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    )
  // As quatro origens do custo, com os nomes da Base de custos
  const origins = (row: SectorBreakEvenRow) =>
    [
      ['Mão de obra', row.labor],
      ['Patrimônios', row.assets],
      ['Depreciação', row.depreciation],
      ['Outros custos', row.other],
    ] as const

  // O que o setor vendeu, por natureza; o terceirizado só quando houve
  const sales = (row: SectorBreakEvenRow) =>
    (
      [
        ['Serviço (máquina e mão de obra)', row.work],
        ['Material', row.material],
        ['Terceirizado', row.outsourced],
      ] as const
    ).filter(
      ([label, part]) =>
        label !== 'Terceirizado' || part.value > 0 || part.cost > 0,
    )

  // As barras: a despesa fixa é o custo do setor no período (o do mês, pelos
  // meses ou pelos dias, como no gráfico da empresa); a variável acompanha o
  // serviço vendido. Só o setor que tem custo ou vendeu serviço
  const periodFactor = data.months ?? Math.max(data.days, 1) / 30
  const bars = productive
    .filter((row) => (row.totalCost ?? 0) > 0 || row.sold > 0)
    .map((row) => ({
      name: row.name,
      fixed: Math.round((row.totalCost ?? 0) * periodFactor),
      variable: Math.round((row.sold * data.chargesPercent) / 100),
      revenue: row.sold,
    }))

  // ActionButton usa Tooltip, que exige um TooltipProvider acima
  return (
    <Card>
      <CardHeader>
        <CardTitle>Custo e ponto de equilíbrio por setor</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* As barras do ponto de equilíbrio, um par por setor (Maicol,
            01/01/2027): a despesa do setor no período e o serviço que ele
            vendeu */}
        {bars.length > 0 && (
          <div className="px-6">
            <BreakEvenBars
              grouped
              title="Despesa e serviço vendido por setor"
              revenueLabel="Serviço vendido"
              groups={bars}
            >
              A despesa fixa é o custo do setor no período. A variável cresce
              com o serviço vendido: tributação, comissão e custo financeiro.
            </BreakEvenBars>
          </div>
        )}
        <TooltipProvider>
          {productive.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="w-[5%]" />
                  <TableHead className="w-[20%]">Setores produtivos</TableHead>
                  {/* O custo próprio fica no detalhe do setor: com o
                      repasse ligado, a coluna a mais empurrava "Falta
                      vender" para fora da tela em 1.085 px; sem repasse,
                      repetia o custo total */}
                  {data.isDistributing && (
                    <TableHead numeric>Administrativo recebido</TableHead>
                  )}
                  <TableHead numeric>Custo total</TableHead>
                  <TableHead numeric>
                    Precisa vender {periodLabel(data)}
                  </TableHead>
                  <TableHead numeric>Serviço vendido</TableHead>
                  <TableHead numeric>Falta vender</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {productive.map((row) => {
                  const isExpanded = expanded.includes(row.id)
                  return (
                    <Fragment key={row.id}>
                      <TableRow>
                        <TableCell>
                          <ActionButton
                            Icon={
                              isExpanded ? IconChevronDown : IconChevronRight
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
                          {row.name}
                        </TableCell>
                        {data.isDistributing && (
                          <TableCell numeric>
                            {money(row.receivedCost)}
                            {/* O percentual ao lado do valor torna o rateio
                                conferível na própria linha, como no legado */}
                            {row.percentage > 0 && (
                              <span className="block text-xs text-gray">
                                {percentOf(row.percentage)} do administrativo
                              </span>
                            )}
                          </TableCell>
                        )}
                        <TableCell numeric className="font-semibold">
                          {money(row.totalCost)}
                        </TableCell>
                        <TableCell numeric>
                          {money(row.breakEven?.periodRequired)}
                        </TableCell>
                        <TableCell numeric>
                          {formatCurrencyToBrl(row.sold)}
                        </TableCell>
                        <TableCell numeric className="font-semibold">
                          <Missing row={row} />
                        </TableCell>
                      </TableRow>
                      {isExpanded && (
                        <TableRow className="bg-gray-50 hover:bg-gray-50">
                          <TableCell />
                          <TableCell colSpan={data.isDistributing ? 6 : 5}>
                            <div className="space-y-3 py-1">
                              {/* De onde vem o custo do setor, com os nomes
                                  da Base de custos */}
                              <div className="flex flex-wrap gap-x-8 gap-y-1 text-sm">
                                {[
                                  ...origins(row),
                                  ['Custo próprio', row.ownCost] as const,
                                ].map(([label, value]) => (
                                  <span key={label}>
                                    <span className="text-gray">{label}</span>{' '}
                                    <span className="font-medium text-gray-900">
                                      {money(value)}
                                    </span>
                                  </span>
                                ))}
                              </div>
                              {/* O que o setor vendeu, por natureza: o
                                  material e o terceirizado à parte do que
                                  foi cobrado pelo trabalho dele, como no
                                  legado */}
                              <table className="w-full max-w-[560px] text-sm">
                                <thead>
                                  <tr className="text-left text-gray">
                                    <th className="py-1 font-normal">
                                      Vendas do setor
                                    </th>
                                    <th className="py-1 text-right font-normal">
                                      Vendido
                                    </th>
                                    <th className="py-1 text-right font-normal">
                                      Custo
                                    </th>
                                    <th className="py-1 text-right font-normal">
                                      Resultado
                                    </th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {sales(row).map(([label, part]) => (
                                    <tr key={label}>
                                      <td className="py-1 text-gray-900">
                                        {label}
                                      </td>
                                      <td className="py-1 text-right">
                                        {formatCurrencyToBrl(part.value)}
                                      </td>
                                      <td className="py-1 text-right">
                                        {formatCurrencyToBrl(part.cost)}
                                      </td>
                                      <td
                                        className={`py-1 text-right font-medium ${
                                          part.value - part.cost < 0
                                            ? 'text-error-700'
                                            : 'text-success-700'
                                        }`}
                                      >
                                        {formatCurrencyToBrl(
                                          part.value - part.cost,
                                        )}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </Fragment>
                  )
                })}
                <TableRow className="bg-gray-50 hover:bg-gray-50">
                  <TableCell />
                  <TableCell className="font-semibold">Total</TableCell>
                  {data.isDistributing && (
                    <TableCell numeric className="font-semibold">
                      {formatCurrencyToBrl(
                        sum(productive, (row) => row.receivedCost),
                      )}
                    </TableCell>
                  )}
                  <TableCell numeric className="font-semibold">
                    {formatCurrencyToBrl(
                      sum(productive, (row) => row.totalCost),
                    )}
                  </TableCell>
                  <TableCell numeric className="font-semibold">
                    {formatCurrencyToBrl(required)}
                  </TableCell>
                  <TableCell numeric className="font-semibold">
                    {formatCurrencyToBrl(sold)}
                  </TableCell>
                  <TableCell numeric className="font-semibold">
                    {/* A soma da coluna: o que passou do ponto num setor
                        não paga o que falta em outro */}
                    {formatCurrencyToBrl(
                      sum(productive, (row) => row.breakEven?.missing),
                    )}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          )}

          {administrative.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="w-[25%]">
                    Setores administrativos
                  </TableHead>
                  <TableHead numeric>Mão de obra</TableHead>
                  <TableHead numeric>Patrimônios</TableHead>
                  <TableHead numeric>Depreciação</TableHead>
                  <TableHead numeric>Outros custos</TableHead>
                  <TableHead numeric>Custo próprio</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {administrative.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-medium">{row.name}</TableCell>
                    {origins(row).map(([label, value]) => (
                      <TableCell key={label} numeric>
                        {money(value)}
                      </TableCell>
                    ))}
                    <TableCell numeric className="font-semibold">
                      {money(row.ownCost)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </TooltipProvider>

        <p className="px-6 pb-6 text-xs text-gray-500">
          Custo do mês na{' '}
          <Link href="/base-de-custos/por-setor" className="underline">
            Base de custos
          </Link>
          . Com {percentOf(data.chargesPercent)} de tributação, comissão e custo
          financeiro da{' '}
          <Link href="/precificacao" className="underline">
            Precificação
          </Link>
          , é quanto cada setor precisa vender para pagar o próprio custo. A
          conta compara com o serviço vendido pelo setor (máquina e mão de
          obra): o material e o terceirizado ficam à parte.
        </p>
      </CardContent>
    </Card>
  )
}
