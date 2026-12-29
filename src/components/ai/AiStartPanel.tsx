'use client'

// A conversa vazia do assistente (15/12/2026): o resumo do dia, com "Abrir"
// e "Perguntar" em cada aviso, perguntas para começar (as da área da tela
// primeiro, só as do plano) e o que o assistente já fez pela empresa no mês.

import { IconRobot } from '@tabler/icons-react'

import { Button } from '@/components/ui/button'
import { FeaturedIcon } from '@/components/ui/featured-icon'
import { Skeleton } from '@/components/ui/skeleton'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { useAiValueSummary } from '@/hooks/useAiDailySummary'
import { cn } from '@/lib/utils'
import type {
  AiActionType,
  AiDailySummary,
  AiValueSummary,
} from '@/types/ai-chat'

type Area = 'vendas' | 'financeiro' | 'fiscal' | 'cadastros'

const STARTERS: { text: string; area: Area; feature?: string }[] = [
  { text: 'Quanto vendi este mês?', area: 'vendas' },
  {
    text: 'Quem devo retomar hoje?',
    area: 'vendas',
    feature: 'sales_follow_up',
  },
  {
    text: 'Quais clientes mais compraram nos últimos 90 dias?',
    area: 'vendas',
  },
  {
    text: 'Quem está em atraso no contas a receber?',
    area: 'financeiro',
    feature: 'accounts_receivable',
  },
  {
    text: 'O que vence esta semana no contas a pagar?',
    area: 'financeiro',
    feature: 'accounts_payable',
  },
  {
    text: 'Como está o caixa hoje?',
    area: 'financeiro',
    feature: 'cash_control',
  },
  {
    text: 'A minha nota fiscal está configurada certo?',
    area: 'fiscal',
    feature: 'nota_fiscal',
  },
  {
    text: 'Alguma nota foi recusada nos últimos dias?',
    area: 'fiscal',
    feature: 'nota_fiscal',
  },
  { text: 'Quais cadastros estão incompletos?', area: 'cadastros' },
  { text: 'Como cadastro um produto vendido por m²?', area: 'cadastros' },
]

const areaOf = (path: string): Area | null => {
  if (path.startsWith('/financeiro')) return 'financeiro'
  if (
    path.startsWith('/nota-fiscal') ||
    path.startsWith('/configuracoes/nota-fiscal')
  ) {
    return 'fiscal'
  }
  if (path.startsWith('/cadastros')) return 'cadastros'
  if (path.startsWith('/vendas')) return 'vendas'
  return null
}

const APPLIED_LABELS: Record<AiActionType, [string, string]> = {
  QUOTATION_DRAFT: ['orçamento montado', 'orçamentos montados'],
  QUICK_SALE_DRAFT: ['venda rápida montada', 'vendas rápidas montadas'],
  ITEM_DESCRIPTION: ['descritivo escrito', 'descritivos escritos'],
  FINANCIAL_CATEGORY: ['categoria aplicada', 'categorias aplicadas'],
  NEXT_CONTACT: ['próximo contato marcado', 'próximos contatos marcados'],
}

const counted = (count: number, [one, many]: [string, string]) =>
  `${count.toLocaleString('pt-BR')} ${count === 1 ? one : many}`

// "Neste mês: 42 pedidos ao assistente · 3 orçamentos montados"
export const valueText = (value: AiValueSummary | null | undefined) => {
  if (!value || (!value.messages && !value.appliedTotal)) return null
  const parts = [
    counted(value.messages, ['pedido ao assistente', 'pedidos ao assistente']),
    ...(Object.keys(APPLIED_LABELS) as AiActionType[])
      .filter((type) => value.applied[type])
      .map((type) => counted(value.applied[type] || 0, APPLIED_LABELS[type])),
  ]
  return `Neste mês: ${parts.join(' · ')}`
}

export function AiStartPanel({
  pathname,
  daily,
  dailyLoading,
  disabled,
  onAsk,
  onOpen,
}: {
  pathname: string
  daily: AiDailySummary | null | undefined
  dailyLoading: boolean
  // Com a cota esgotada, só o resumo do dia (que não gasta a cota)
  disabled?: boolean
  onAsk: (text: string) => void
  onOpen: (href: string) => void
}) {
  const { hasFeature } = usePlanFeatures()
  const { data: value } = useAiValueSummary(true)

  const area = areaOf(pathname)
  const starters = STARTERS.filter(
    (starter) => !starter.feature || hasFeature(starter.feature),
  )
    .sort((a, b) => Number(b.area === area) - Number(a.area === area))
    .slice(0, 4)
  const items = daily?.items || []
  // A conta nova só tem os primeiros passos: não são avisos do dia
  const onlySetup =
    items.length > 0 && items.every((item) => item.key.startsWith('setup_'))
  const monthValue = valueText(value)

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5 py-2">
      {/* Com avisos do dia, a apresentação sai da frente: os avisos e as
          perguntas prontas cabem sem rolar */}
      {(!items.length || onlySetup) && (
        <div className="text-center">
          <FeaturedIcon
            tone="brand"
            size="lg"
            Icon={IconRobot}
            className="mx-auto mb-3 flex"
          />
          <p className="text-sm font-semibold text-gray-800">
            Como posso ajudar?
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Pergunte sobre caixa, vendas, clientes, relatórios ou o uso do
            sistema. Para montar um orçamento, cole o pedido do cliente ou use o
            “Montar com IA” na tela de orçamentos, que também aceita áudio e
            foto.
          </p>
        </div>
      )}

      {(dailyLoading || daily) && (
        <section className="rounded-lg border border-gray-200 bg-white p-4">
          <p className="text-sm font-semibold text-gray-800">
            {onlySetup ? 'Primeiros passos' : 'Hoje'}
          </p>
          {dailyLoading ? (
            <div className="mt-3 space-y-2" aria-label="Carregando">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-4/5" />
            </div>
          ) : items.length ? (
            <ul className="mt-2 divide-y divide-gray-100">
              {items.map((item) => (
                <li
                  key={item.key}
                  className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2"
                >
                  <span
                    className={cn(
                      'size-2 shrink-0 rounded-full',
                      item.tone === 'attention'
                        ? 'bg-warning-500'
                        : 'bg-gray-300',
                    )}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-gray-800">{item.title}</p>
                    {item.detail && (
                      <p className="text-xs text-gray-500">{item.detail}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="neutralOutline"
                      onClick={() => onOpen(item.href)}
                    >
                      Abrir
                    </Button>
                    {item.ask && !disabled && (
                      <Button
                        type="button"
                        size="sm"
                        variant="neutralGhost"
                        onClick={() => onAsk(item.ask as string)}
                      >
                        Perguntar
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-xs text-gray-500">
              Nada pedindo atenção hoje.
            </p>
          )}
        </section>
      )}

      {!disabled && starters.length > 0 && (
        <section>
          <p className="mb-2 text-xs font-medium text-gray-600">
            Experimente perguntar
          </p>
          <div className="flex flex-wrap gap-2">
            {starters.map((starter) => (
              <SuggestionChip
                key={starter.text}
                text={starter.text}
                onClick={() => onAsk(starter.text)}
              />
            ))}
          </div>
        </section>
      )}

      {monthValue && (
        <p className="text-center text-xs text-gray-500">{monthValue}</p>
      )}
    </div>
  )
}

// A sugestão pronta: um clique envia a pergunta
export function SuggestionChip({
  text,
  onClick,
  disabled,
}: {
  text: string
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="rounded-full border border-brand-200 bg-white px-3 py-1.5 text-left text-xs text-brand-700 transition-colors hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {text}
    </button>
  )
}
