'use client'

// A tabela padrão de precificação (Maicol, 24/12/2026): onde o sistema fala
// de preço de um recurso, a tabela é esta, com as mesmas colunas e o mesmo
// botão de precificar. Hoje serve a tela Precificação (mão de obra,
// máquinas, materiais e produtos) e a seção Precificação do patrimônio.

// React / Next
import Link from 'next/link'

// UI
import {
  Table,
  TableRow,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'

// Components
import { ActionButton } from '@/components/common/ActionButton'
import { PermissionGate } from '@/components/common/PermissionGate'
import { TableSkeletonRows } from '@/components/common/TableSkeleton'

// Types
import type { PricingGroup, PricingItem } from '../types'

// Hooks / Store / Consts
import { cn, formatCurrencyToBrl } from '@/lib/utils'
import { priceRuleObj, pricingStatusObj } from '@/consts/pricing'

// Icons
import { IconCurrencyReal } from '@tabler/icons-react'

const formatValue = (value: number | null) =>
  value === null ? '-' : formatCurrencyToBrl(value)

const formatDate = (date: string | null) =>
  date ? new Date(`${date}T00:00:00`).toLocaleDateString('pt-BR') : '-'

// Margem em % com uma casa, como a API manda
const formatMargin = (margin: number | null) =>
  margin === null ? '-' : `${margin.toFixed(1).replace('.', ',')}%`

interface Props {
  group: PricingGroup
  items: PricingItem[]
  isLoading?: boolean
  // O título da primeira coluna ("Item", "Setor")
  itemHeader?: string
  // A marcação das linhas, para o "aplicar preço sugerido"; sem ela, a
  // coluna da caixa não aparece
  selection?: {
    selected: string[]
    allSelected: boolean
    onToggle: (id: string) => void
    onTogglePage: () => void
  }
  onPrice: (item: PricingItem) => void
}

export function PricingTable({
  group,
  items,
  isLoading,
  itemHeader = 'Item',
  selection,
  onPrice,
}: Props) {
  return (
    <Table className="min-w-[1000px]">
      <TableHeader>
        <TableRow className="bg-gray-50">
          {selection && (
            <TableHead className="w-[40px]">
              <Checkbox
                aria-label="Marcar os itens da página"
                checked={selection.allSelected}
                onCheckedChange={selection.onTogglePage}
              />
            </TableHead>
          )}

          <TableHead className="w-[24%] min-w-[200px]">{itemHeader}</TableHead>
          <TableHead className="w-[12%]">Unidade</TableHead>
          <TableHead numeric className="w-[12%]">
            Custo atual
          </TableHead>
          <TableHead className="w-[12%]">Custo atualizado em</TableHead>
          <TableHead className="w-[10%]">Tipo de preço</TableHead>
          <TableHead numeric className="w-[12%]">
            Preço praticado
          </TableHead>
          <TableHead numeric className="w-[10%]">
            Margem atual
          </TableHead>
          <TableHead className="w-[14%]">Status</TableHead>
          <TableHead className="w-[6%]" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading ? (
          <TableSkeletonRows cols={selection ? 10 : 9} rows={6} />
        ) : (
          items.map((item) => (
            <TableRow key={item.id}>
              {selection && (
                <TableCell>
                  <Checkbox
                    aria-label={`Marcar ${item.name}`}
                    checked={selection.selected.includes(item.id)}
                    onCheckedChange={() => selection.onToggle(item.id)}
                  />
                </TableCell>
              )}

              <TableCell>
                <p className="font-medium">{item.name}</p>
                {/* Código e setor podem vir nulos (o grupo de bens não tem
                    código) */}
                <p className="text-sm text-gray">
                  {[
                    item.code,
                    // Na mão de obra o item é o próprio setor
                    item.sector === item.name ? null : item.sector,
                  ]
                    .filter(Boolean)
                    .join(' · ') || '-'}
                </p>
                {/* Junto do nome, e não na coluna Status: numa janela estreita
                    as últimas colunas ficam fora da vista (30/12/2026). O
                    custo e o preço são de cada configuração produtiva */}
                {item.needsSetup && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Badge status variant="warningLight">
                      Falta configurar
                    </Badge>
                    <Link
                      href={`/configuracoes/empresa-e-sistema/patrimonios?patrimonio=${encodeURIComponent(item.id.replace('asset:', ''))}`}
                      className="whitespace-nowrap text-sm font-semibold text-brand-600 underline underline-offset-2"
                    >
                      Configurar
                    </Link>
                  </div>
                )}
              </TableCell>
              <TableCell className="text-sm">{item.unit || '-'}</TableCell>
              <TableCell numeric>{formatValue(item.cost)}</TableCell>
              <TableCell className="text-sm text-gray">
                {formatDate(item.costUpdatedAt)}
              </TableCell>
              <TableCell>
                {item.needsSetup ? (
                  '-'
                ) : (
                  <Badge variant={priceRuleObj[item.rule].variant}>
                    {priceRuleObj[item.rule].text}
                  </Badge>
                )}
              </TableCell>
              <TableCell numeric>{formatValue(item.price)}</TableCell>
              <TableCell
                className={cn(
                  'text-right font-medium',
                  item.margin !== null && item.margin < 0 && 'text-error-700',
                )}
              >
                {formatMargin(item.margin)}
              </TableCell>
              <TableCell>
                {item.needsSetup ? (
                  '-'
                ) : (
                  <Badge
                    status
                    variant={pricingStatusObj[item.status]?.variant}
                  >
                    {pricingStatusObj[item.status]?.text || '-'}
                  </Badge>
                )}
              </TableCell>
              <TableCell>
                <div className="flex justify-end gap-1">
                  {!item.needsSetup && (
                    <PermissionGate permissions={['cost:pricing:edit']}>
                      {group === 'products' ? (
                        // Só leitura nesta etapa. Não é `disabled` porque o
                        // botão desabilitado não mostra a dica
                        <ActionButton
                          Icon={IconCurrencyReal}
                          tooltip="O preço do produto é definido no cadastro do produto"
                          aria-disabled
                          className="cursor-not-allowed opacity-40"
                        />
                      ) : (
                        <ActionButton
                          Icon={IconCurrencyReal}
                          tooltip={`Precificar ${item.name}`}
                          onClick={() => onPrice(item)}
                        />
                      )}
                    </PermissionGate>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  )
}
