'use client'

// A locação no START (Maicol, 27/11/2026, T12): o setor Locação continua,
// com poucos produtos na estrutura simples de hoje. É um produto comum, sem
// tipo marcado: um nome, uma unidade e um preço. A venda serve para lançar
// no financeiro. Período, datas, reserva e contrato entram no LITE.

import { useState } from 'react'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { BrlInput } from '@/components/common/BrlInput'

import { formatBrl, unitOf, type RentalProduct } from '../data'
import { PlanLock } from './PlanLock'

const unitLabel = (product: RentalProduct) => unitOf(product) || 'unidade'

export function RentalStartProduct({
  product,
  onChange,
}: {
  product: RentalProduct
  onChange: (product: RentalProduct) => void
}) {
  const first = product.periods[0]

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Produto do setor Locação</CardTitle>
          <CardDescription>
            Configurações › Produtos › Novo produto. No Start é o cadastro comum
            de produto, sem nada próprio da locação: nome, setor, unidade e
            preço.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 px-6 pb-6 md:grid-cols-4">
          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="start-name">Nome</Label>
            <Input
              id="start-name"
              value={product.name}
              onChange={(event) =>
                onChange({ ...product, name: event.target.value })
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="start-sector">Setor</Label>
            <Input id="start-sector" value="Locação" disabled />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="start-unit">Vendido por</Label>
            <Input id="start-unit" value={unitLabel(product)} disabled />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="start-price">Preço</Label>
            <BrlInput
              id="start-price"
              value={first.priceCents}
              onChange={(priceCents) =>
                onChange({
                  ...product,
                  periods: product.periods.map((period, index) =>
                    index === 0 ? { ...period, priceCents } : period,
                  ),
                })
              }
            />
          </div>
          <p className="self-end text-sm text-gray md:col-span-3">
            O período fica no nome ou na descrição do produto, se a empresa
            quiser (&quot;Outdoor Av. Brasil, bissemana&quot;). O sistema não
            controla datas no Start.
          </p>
        </CardContent>
      </Card>

      <PlanLock
        plan="START"
        from="LITE"
        title="Produto de locação"
        locked="No Lite a empresa liga a locação em O que a empresa faz, e o produto ganha o tipo Locação: os períodos com o valor de cada um, a quantidade disponível e os dados do ponto (endereço, face, medida da arte). O produto do Start continua o mesmo; só recebe os campos novos."
      />
    </div>
  )
}

export function RentalStartQuotation({
  products,
}: {
  products: RentalProduct[]
}) {
  const [quantity, setQuantity] = useState(1)
  const product = products[0]
  const price = product.periods[0].priceCents

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Item do orçamento</CardTitle>
          <CardDescription>
            No Start a locação entra no orçamento como qualquer produto:
            quantidade e valor. A venda aprovada vai para o financeiro, e a
            receita aparece no setor Locação.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-6 pb-6">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead>Produto</TableHead>
                <TableHead className="w-32">Quantidade</TableHead>
                <TableHead className="text-right">Valor unitário</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className="font-medium">{product.name}</TableCell>
                <TableCell>
                  <Input
                    type="number"
                    min={1}
                    aria-label="Quantidade"
                    value={quantity}
                    onChange={(event) =>
                      setQuantity(Math.max(1, Number(event.target.value) || 1))
                    }
                  />
                </TableCell>
                <TableCell className="text-right">{formatBrl(price)}</TableCell>
                <TableCell className="text-right font-medium">
                  {formatBrl(price * quantity)}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <PlanLock
        plan="START"
        from="LITE"
        title="Datas, reserva e cobrança mensal"
        locked="No Lite o item de locação pede a data de início e o período, calcula o fim, reserva o bem quando o orçamento vai para o cliente e avisa quando o período já está ocupado. A locação longa pode ser cobrada todo mês."
      />
    </div>
  )
}
