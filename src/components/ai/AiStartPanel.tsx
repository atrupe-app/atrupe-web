'use client'

// A conversa vazia do assistente (15/12/2026): o resumo do dia, com "Abrir"
// e "Perguntar" em cada aviso, perguntas para começar (as da área da tela
// primeiro, só as do plano) e o que o assistente já fez pela empresa no mês.
// Desde 29/12/2026, cada aviso tem "Resolvido" e "Lembrar amanhã", e a pessoa
// pode receber o resumo por e-mail de manhã.

import { useState } from 'react'
import { IconCheck, IconClock, IconRobot } from '@tabler/icons-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { FeaturedIcon } from '@/components/ui/featured-icon'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { useAiNotices } from '@/hooks/useAiNotices'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { useAiValueSummary } from '@/hooks/useAiDailySummary'
import { cn } from '@/lib/utils'
import type {
  AiActionType,
  AiDailyItem,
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
  const { mark, setMorningEmail } = useAiNotices()
  // O último aviso tirado da lista, para o "Desfazer"
  const [removed, setRemoved] = useState<{
    item: AiDailyItem
    action: 'resolved' | 'tomorrow'
  } | null>(null)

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

  const remove = async (item: AiDailyItem, action: 'resolved' | 'tomorrow') => {
    setRemoved({ item, action })
    const res = await mark(action, [item])
    if (res.success) return
    setRemoved(null)
    toast.error(res.message || 'Não foi possível guardar o aviso.')
  }

  const undo = async () => {
    if (!removed) return
    setRemoved(null)
    const res = await mark('reopen', [removed.item])
    if (!res.success) toast.error('Não foi possível desfazer.')
  }

  const switchEmail = async (enabled: boolean) => {
    const res = await setMorningEmail(enabled)
    if (!res.success) {
      toast.error(res.message || 'Não foi possível salvar a sua escolha.')
    }
  }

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
                        : 'bg-gray-400',
                    )}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-gray-800">{item.title}</p>
                    {item.detail && (
                      <p className="text-xs text-gray-500">{item.detail}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-1 max-sm:w-full max-sm:pl-4">
                    {item.href && (
                      <Button
                        type="button"
                        size="sm"
                        variant="neutralOutline"
                        onClick={() => onOpen(item.href as string)}
                      >
                        Abrir
                      </Button>
                    )}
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
                    {/* No computador, só o ícone com a dica; no celular não
                        há dica, e o texto aparece */}
                    <Button
                      type="button"
                      size="sm"
                      variant="neutralGhost"
                      LeftIcon={IconCheck}
                      title="Resolvido"
                      onClick={() => remove(item, 'resolved')}
                    >
                      <span className="sm:sr-only">Resolvido</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="neutralGhost"
                      LeftIcon={IconClock}
                      title="Lembrar amanhã"
                      onClick={() => remove(item, 'tomorrow')}
                    >
                      <span className="sm:sr-only">Lembrar amanhã</span>
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-xs text-gray-500">
              Nada pedindo atenção hoje.
            </p>
          )}
          {removed && (
            <div
              className="mt-2 flex items-center justify-between gap-3 rounded-md bg-gray-50 px-3 py-1.5"
              role="status"
            >
              <p className="min-w-0 text-xs text-gray-600">
                <span className="font-medium">{removed.item.title}</span>{' '}
                {/* O primeiro passo dispensado não volta; a pendência volta,
                    para o "Resolvido" sem querer não a esconder */}
                {removed.action === 'tomorrow'
                  ? 'volta amanhã.'
                  : removed.item.key.startsWith('setup_')
                    ? 'saiu da lista.'
                    : 'saiu da lista. Volta se entrar algo novo ou se continuar pendente em 7 dias.'}
              </p>
              <Button
                type="button"
                size="sm"
                variant="neutralGhost"
                onClick={undo}
              >
                Desfazer
              </Button>
            </div>
          )}
          {/* Os primeiros passos não vão no e-mail: a chave espera os avisos */}
          {daily && (!onlySetup || daily.morningEmail) && (
            <div className="mt-2 flex items-center justify-between gap-3 border-t border-gray-100 pt-3">
              <label
                htmlFor="ai-morning-email"
                className="min-w-0 cursor-pointer"
              >
                <span className="block text-xs font-medium text-gray-700">
                  Receber por e-mail de manhã
                </span>
                <span className="block text-xs text-gray-500">
                  De segunda a sábado, depois das 7h, só quando houver aviso.
                </span>
              </label>
              <Switch
                id="ai-morning-email"
                sizing="sm"
                checked={daily.morningEmail}
                onCheckedChange={switchEmail}
              />
            </div>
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
