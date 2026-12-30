'use client'

// O custo de cada linha de cobrança do produto (Maicol, 29/11/2026). O
// produto com mais de uma cobrança (Adesivo por m² e Instalação por hora)
// mostra, para cada uma, o preço que a pessoa cobra, o custo das etapas
// ligadas a ela e o sugerido. O preço continua sendo o da pessoa: usar o
// sugerido é escolha dela, linha a linha. Só aparece para quem vê valores, e
// só nesta tela: nada disto vai ao orçamento.

import { Button } from '@/components/ui/button'
import { PermissionGate } from '@/components/common/PermissionGate'
import { formatCurrencyToBrl } from '@/lib/utils'

import { SuggestedIsCost } from './SuggestedIsCost'
import { suggestedCoversCost, unitSymbol, type ChargeLine } from '../assembly'

const money = (value: number | null) =>
  value === null ? '-' : formatCurrencyToBrl(value)

const amountText = (value: number) =>
  value.toLocaleString('pt-BR', { maximumFractionDigits: 3 })

export function ChargeCosts({
  charges,
  unassigned,
  onAdopt,
  canEdit,
}: {
  charges: ChargeLine[]
  unassigned: { stages: number; cost: number; sale: number }
  onAdopt: (charge: ChargeLine) => void
  canEdit: string[]
}) {
  return (
    <div className="rounded-lg border border-gray-200">
      <div className="border-b border-gray-200 px-4 py-3">
        <p className="text-sm font-semibold text-gray-900">
          Custo de cada cobrança
        </p>
        <p className="text-xs text-gray">
          O preço é o que você cobra em cada linha. A composição mostra quanto
          custam as etapas ligadas a ela, na medida simulada.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-gray">
              <th className="px-4 py-2 font-medium">Cobrança</th>
              <th className="px-4 py-2 font-medium">Você cobra</th>
              <th className="px-4 py-2 font-medium">Custo</th>
              <th className="px-4 py-2 font-medium">Sobra</th>
              <th className="px-4 py-2 font-medium">Sugerido</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody>
            {charges.map((charge) => {
              const unit = unitSymbol[charge.unitKind]
              const same =
                charge.suggestedUnitPrice !== null &&
                charge.unitPrice === charge.suggestedUnitPrice
              return (
                <tr key={charge.id} className="border-t border-gray-100">
                  <td className="px-4 py-2">
                    <span className="font-medium text-gray-900">
                      {charge.name}
                    </span>
                    <span className="block text-xs text-gray">
                      {amountText(charge.amount)} {unit}
                      {' · '}
                      {charge.stages === 0
                        ? 'nenhuma etapa ligada'
                        : charge.stages === 1
                          ? '1 etapa'
                          : `${charge.stages} etapas`}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-2">
                    {charge.unitPrice === null
                      ? 'Sem preço'
                      : `${money(charge.unitPrice)} por ${unit}`}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2">
                    {charge.stages ? money(charge.cost) : '-'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2">
                    {charge.margin === null
                      ? '-'
                      : `${charge.margin.toLocaleString('pt-BR')} %`}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2">
                    {charge.suggestedUnitPrice === null
                      ? '-'
                      : `${money(charge.suggestedUnitPrice)} por ${unit}`}
                  </td>
                  <td className="px-4 py-2 text-right">
                    {charge.suggestedUnitPrice ? (
                      same ? (
                        <span className="text-xs text-gray">Já é o preço.</span>
                      ) : !suggestedCoversCost(charge.sale, charge.cost) ? (
                        <SuggestedIsCost />
                      ) : (
                        <PermissionGate permissions={canEdit}>
                          <Button
                            type="button"
                            size="sm"
                            variant="link"
                            className="h-auto p-0 text-xs font-semibold text-brand-600 underline underline-offset-2"
                            onClick={() => onAdopt(charge)}
                          >
                            Usar preço sugerido
                          </Button>
                        </PermissionGate>
                      )
                    ) : null}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {/* A etapa vazia (Criação e Acabamento vindos do LITE) não tem custo:
          não há o que avisar */}
      {unassigned.stages > 0 && unassigned.cost > 0 && (
        <p className="border-t border-gray-200 px-4 py-3 text-xs text-gray-700">
          Custo sem cobrança:{' '}
          <strong className="text-gray-900">{money(unassigned.cost)}</strong>
          {unassigned.stages === 1
            ? ', de 1 etapa que não está ligada a nenhuma cobrança.'
            : `, de ${unassigned.stages} etapas que não estão ligadas a nenhuma cobrança.`}{' '}
          Entra no custo do produto e não vai para o preço de nenhuma linha.
        </p>
      )}
    </div>
  )
}
