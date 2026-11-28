'use client'

// O financeiro da locação no LITE: os contratos em andamento e o aviso dos
// que vencem, com o Renovar. Decisões do Maicol em 28/11/2026: não há
// cobrança própria da locação (valem as condições de pagamento do
// orçamento; continuar é renovar por novo prazo), não há "encerrar
// contrato", e o resultado por bem fica para o PRO, que tem o patrimônio e
// as despesas do ponto.

import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

import { PRODUCTS, RESERVATIONS, daysBetween, formatDate, today } from '../data'

// Avisa com esta antecedência que o contrato vai vencer
const RENEWAL_DAYS = 15

export function RentalFinance() {
  const contracts = RESERVATIONS.filter(
    (reservation) => reservation.status === 'APPROVED',
  ).map((reservation) => {
    const product = PRODUCTS.find((item) => item.id === reservation.productId)
    // Dias que faltam, contando hoje
    const left = daysBetween(today(), reservation.end)
    return { reservation, product, left }
  })

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Contratos de locação</CardTitle>
          <CardDescription>
            Financeiro › Contratos de locação. Cada contrato aprovado, a
            cobrança dele em Contas a receber e o aviso de quem está para
            vencer.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-6 pb-6">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead>Bem</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Período</TableHead>
                <TableHead>Cobrança</TableHead>
                <TableHead>Situação</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {contracts.map(({ reservation, product, left }) => {
                const started = reservation.start <= today()
                // Só o contrato longo e já em andamento pede renovação
                const expiring =
                  started &&
                  left <= RENEWAL_DAYS &&
                  daysBetween(reservation.start, reservation.end) >= 30
                return (
                  <TableRow key={reservation.id}>
                    <TableCell className="font-medium text-gray-900">
                      {product?.name}
                    </TableCell>
                    <TableCell>{reservation.client}</TableCell>
                    <TableCell>
                      {formatDate(reservation.start)} a{' '}
                      {formatDate(reservation.end)}
                    </TableCell>
                    <TableCell>Pela condição do orçamento</TableCell>
                    <TableCell>
                      {expiring ? (
                        <Badge variant="warningLight">
                          Vence em {left} {left === 1 ? 'dia' : 'dias'}
                        </Badge>
                      ) : !started ? (
                        <Badge variant="blueLight">
                          Começa em {formatDate(reservation.start)}
                        </Badge>
                      ) : (
                        <Badge variant="successLight">Em andamento</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {expiring && (
                        <div className="flex justify-end">
                          <Button
                            type="button"
                            size="sm"
                            onClick={() =>
                              toast.success(
                                'Na tela real, abre um novo orçamento com o mesmo bem a partir do dia seguinte ao fim.',
                              )
                            }
                          >
                            Renovar
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <p className="rounded-lg border border-gray-200 bg-white p-4 text-sm text-gray-700">
        O resultado de cada bem (o que recebeu, o que custou e a ocupação) fica
        na aba Composição, do Pro, que tem o patrimônio e as despesas do ponto.
      </p>
    </div>
  )
}
