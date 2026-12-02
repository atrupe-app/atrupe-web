'use client'

// Vitrine dos micrográficos e dos ícones duotone (26/11/2026): as peças do
// design system com dados de exemplo, nos estados que as telas usam

import {
  MeterBar,
  Sparkline,
  StackMeter,
} from '@/components/common/charts/micro'
import { DuoIcon } from '@/components/ui/duo-icon'
import { formatCurrencyToBrl } from '@/lib/utils'
import {
  Factory,
  Package,
  Receipt,
  Storefront,
  Wallet,
} from '@phosphor-icons/react'

export const dynamic = 'force-dynamic'

const months = [
  'Dez',
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
]
const series = (values: number[]) =>
  values.map((value, i) => ({ label: months[i] ?? String(i), value }))

const revenue = series(
  [42, 38, 51, 47, 55, 61, 58, 66, 63, 71, 69, 78].map((v) => v * 1000),
)
const cash = series(
  [12, 14, 11, 9, 13, 15, 16, 14, 12, 10, 8, 6].map((v) => v * 1000),
)

export default function MicrograficosPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-10 p-8">
      <header>
        <h1 className="type-page-title">Micrográficos</h1>
        <p className="type-page-subtitle mt-1">
          Números que ganham forma sem virar um gráfico inteiro.
        </p>
      </header>

      <section className="space-y-4">
        <h2 className="type-section-title">Sparkline</h2>
        <div className="grid gap-6 sm:grid-cols-3">
          <div className="rounded-lg border border-gray-200 bg-white p-5">
            <p className="type-kpi-label">Vendas aprovadas</p>
            <p className="type-kpi-value">{formatCurrencyToBrl(7800000)}</p>
            <Sparkline
              points={revenue}
              label="Vendas por mês"
              format={(v) => formatCurrencyToBrl(v * 100)}
              className="mt-2"
            />
          </div>
          <div className="rounded-lg border border-gray-200 bg-white p-5">
            <p className="type-kpi-label">Saldo do caixa</p>
            <p className="type-kpi-value">{formatCurrencyToBrl(600000)}</p>
            <Sparkline
              points={cash}
              label="Saldo por dia"
              tone="money"
              format={(v) => formatCurrencyToBrl(v * 100)}
              className="mt-2"
            />
          </div>
          <div className="rounded-lg border border-gray-200 bg-white p-5">
            <p className="type-kpi-label">Conta no vermelho</p>
            <p className="type-kpi-value text-error-600">
              − {formatCurrencyToBrl(120000)}
            </p>
            <Sparkline
              points={series([5, 3, 1, -1, -2, -1.2].map((v) => v * 1000))}
              label="Saldo por dia"
              tone="error"
              format={(v) => formatCurrencyToBrl(v * 100)}
              className="mt-2"
            />
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="type-section-title">Medidor</h2>
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-4 rounded-lg border border-gray-200 bg-white p-5">
            {[
              { name: 'Lona 440 g', qty: 12, min: 20 },
              { name: 'ACM 3 mm', qty: 26, min: 20 },
              { name: 'Vinil brilho', qty: 70, min: 20 },
            ].map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between gap-6"
              >
                <span className="text-sm">{item.name}</span>
                <span className="w-32 text-right text-sm tabular-nums">
                  {item.qty} m²
                  <MeterBar
                    value={item.qty}
                    max={Math.max(item.min * 2, item.qty)}
                    marker={item.min}
                    tone={
                      item.qty < item.min
                        ? 'error'
                        : item.qty < item.min * 1.5
                          ? 'warning'
                          : 'neutral'
                    }
                    label={`${item.qty} m² em estoque; mínimo ${item.min} m²`}
                    className="ml-auto mt-2 w-20"
                  />
                </span>
              </div>
            ))}
            <p className="type-helper">Estoque contra o mínimo (o traço)</p>
          </div>
          <div className="space-y-4 rounded-lg border border-gray-200 bg-white p-5">
            <div className="space-y-1.5">
              <StackMeter
                segments={[
                  { value: 3500, tone: 'neutral', label: 'Já usado' },
                  { value: 2400, tone: 'error', label: 'Esta venda' },
                ]}
                marker={5000}
                label="Crédito: 3.500 usados e 2.400 desta venda, limite 5.000"
              />
              <p className="text-xs tabular-nums text-gray-700">
                Já usado R$ 3.500,00 · esta venda R$ 2.400,00 · limite R$
                5.000,00
              </p>
            </div>
            <div className="flex items-center gap-2">
              <MeterBar
                value={64}
                max={100}
                tone="money"
                label="64% recebido"
                className="w-24"
              />
              <span className="text-xs tabular-nums text-gray-600">64%</span>
            </div>
            <p className="type-helper">
              Crédito do cliente e recebido do previsto
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="type-section-title">Ícones duotone</h2>
        <div className="flex flex-wrap items-end gap-8 rounded-lg border border-gray-200 bg-white p-6">
          <DuoIcon icon={Storefront} size="md" />
          <DuoIcon icon={Wallet} size="lg" tone="brand" />
          <DuoIcon icon={Factory} size="xl" />
          <DuoIcon icon={Receipt} size="2xl" tone="money" />
          <DuoIcon icon={Package} size="3xl" tone="brand" />
          <DuoIcon icon={Storefront} size="4xl" tone="brand" />
        </div>
      </section>
    </div>
  )
}
