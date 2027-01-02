'use client'

// As locações em andamento (área 14; Maicol, 28/11/2026): as vendas
// aprovadas com item de locação que ainda não terminou, das que vencem
// primeiro às que vencem depois. A que já começou e vence em até 15 dias
// ganha a marca e o Renovar em destaque. A locação termina sozinha na data
// do fim e sai da lista: não há "concluir". Renovar abre um orçamento novo
// com os mesmos itens e o mesmo período, a partir do dia seguinte ao fim
// (o mesmo botão da ordem de serviço).

import { HelpButton } from '@/components/common/HelpButton'
import { useState } from 'react'
import { toast } from 'sonner'
import { useQuery } from '@tanstack/react-query'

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
import { ItemPhoto } from '@/components/common/ItemPhoto'
import { PermissionGate } from '@/components/common/PermissionGate'
import { createItemNew } from '@/actions/_cruds'
import { getOngoingRentals, type OngoingRental } from '@/actions/rental'
import { useRouter } from '@/hooks/useRouter'
import { usePlanErrorToast } from '@/hooks/usePlanErrorToast'

// As datas da locação são dias inteiros, gravados em UTC
const day = (value: string) => {
  const [year, month, date] = value.slice(0, 10).split('-')
  return `${date}/${month}/${year}`
}

function Situation({ rental }: { rental: OngoingRental }) {
  if (rental.expiring)
    return (
      <Badge variant="warningLight">
        Vence em {rental.daysLeft} {rental.daysLeft === 1 ? 'dia' : 'dias'}
      </Badge>
    )
  if (!rental.started)
    return <Badge variant="blueLight">Começa em {day(rental.start)}</Badge>
  return <Badge variant="successLight">Em andamento</Badge>
}

export function OngoingRentals() {
  const router = useRouter()
  const { notifyActionError } = usePlanErrorToast()
  const [renewing, setRenewing] = useState<string | null>(null)
  const { data: res, isLoading } = useQuery({
    queryKey: ['rental-ongoing'],
    queryFn: () => getOngoingRentals(),
  })
  const rentals = res?.data ?? []

  const renew = async (rental: OngoingRental) => {
    setRenewing(rental.id)
    const result = await createItemNew({
      route: `/sale/quotation/${rental.quotationId}/duplicate`,
      data: { renewRental: true },
    })
    setRenewing(null)
    if (!result.success) {
      notifyActionError(result)
      return
    }
    toast.success(
      'Orçamento da renovação aberto: confira o período e defina o pagamento.',
    )
    router.push(`/vendas/orcamentos/${result.data.id}`)
  }

  return (
    <div className="p-4">
      <Card>
        <CardHeader className="flex-row items-start justify-between gap-4">
          <div className="space-y-1.5">
            <CardTitle>Locações em andamento</CardTitle>
            <CardDescription>
              As vendas aprovadas com locação que ainda não terminou, das que
              vencem primeiro às que vencem depois. A locação termina sozinha na
              data do fim e sai desta lista.
            </CardDescription>
          </div>
          <HelpButton />
        </CardHeader>
        <CardContent className="px-6 pb-6">
          {isLoading ? (
            <p className="text-sm text-gray">Carregando as locações…</p>
          ) : !rentals.length ? (
            <p className="text-sm text-gray">
              Nenhuma locação em andamento. Elas aparecem aqui quando o
              orçamento com um produto do tipo Locação é aprovado.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead>Locação</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Período</TableHead>
                  <TableHead>Situação</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {rentals.map((rental) => (
                  <TableRow key={rental.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <ItemPhoto url={rental.imageUrl} name={rental.name} />
                        <div>
                          <p className="font-medium text-gray-900">
                            {rental.quantity > 1 ? `${rental.quantity} × ` : ''}
                            {rental.name}
                          </p>
                          <p className="text-xs text-gray">
                            Orçamento {rental.quotationNumber ?? '-'}
                            {rental.seller ? ` · ${rental.seller}` : ''}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{rental.client ?? '-'}</TableCell>
                    <TableCell>
                      {day(rental.start)} a {day(rental.end)}
                    </TableCell>
                    <TableCell>
                      <Situation rental={rental} />
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap justify-end gap-2">
                        {rental.orderId ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="neutralOutline"
                            onClick={() =>
                              router.push(
                                `/vendas/ordens-de-servico/${rental.orderId}`,
                              )
                            }
                          >
                            Ordem de serviço
                          </Button>
                        ) : null}
                        <Button
                          type="button"
                          size="sm"
                          variant="neutralOutline"
                          onClick={() =>
                            router.push(
                              `/vendas/orcamentos/${rental.quotationId}/contrato`,
                            )
                          }
                        >
                          Contrato
                        </Button>
                        <PermissionGate permissions={['sale:quotation:create']}>
                          <Button
                            type="button"
                            size="sm"
                            variant={
                              rental.expiring ? 'default' : 'neutralOutline'
                            }
                            onClick={() => renew(rental)}
                            isLoading={renewing === rental.id}
                            disabled={!!renewing}
                          >
                            Renovar
                          </Button>
                        </PermissionGate>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
