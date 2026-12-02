'use client'

// Micrográficos (26/11/2026): números que ganham forma sem virar um gráfico
// inteiro. Seguem o contrato do bloco de indicador (dataviz):
// - Sparkline: linha fina no tom recessivo, o período atual na cor de
//   destaque, sem eixo nem grade; a dica do mouse acrescenta, nunca esconde
//   (o número continua escrito ao lado)
// - MeterBar: uma razão contra um limite, com o trilho num tom mais claro da
//   mesma família do preenchimento e as pontas redondas
// Os dois descrevem o que mostram no nome acessível

import { useId, useMemo, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

type Tone = 'brand' | 'money' | 'neutral' | 'warning' | 'error'

// Preenchimento e trilho de cada papel de cor (globals.css)
const TONE: Record<Tone, { fill: string; track: string }> = {
  brand: { fill: 'var(--brand-500)', track: 'var(--brand-100)' },
  money: { fill: 'var(--success-600)', track: 'var(--success-100)' },
  neutral: { fill: 'var(--gray-500)', track: 'var(--gray-200)' },
  warning: { fill: 'var(--warning-500)', track: 'var(--warning-100)' },
  error: { fill: 'var(--error-500)', track: 'var(--error-100)' },
}

export type SparkPoint = { label: string; value: number }

type SparklineProps = {
  points: SparkPoint[]
  /** Como escrever o valor na dica e no nome acessível */
  format?: (value: number) => string
  /** O que a linha mede, para o nome acessível ("Receita por mês") */
  label: string
  /** Cor do último ponto, o período atual */
  tone?: Tone
  /** Preenche a área sob a linha com um véu do destaque */
  area?: boolean
  width?: number
  height?: number
  className?: string
}

export function Sparkline({
  points,
  format = (v) => String(v),
  label,
  tone = 'brand',
  area = true,
  width = 120,
  height = 32,
  className,
}: SparklineProps) {
  const gradient = useId()
  const box = useRef<SVGSVGElement>(null)
  const [hover, setHover] = useState<number | null>(null)
  const pad = 3

  const geometry = useMemo(() => {
    const values = points.map((p) => p.value)
    const min = Math.min(0, ...values)
    const max = Math.max(...values, min + 1)
    const step = points.length > 1 ? (width - pad * 2) / (points.length - 1) : 0
    const xy = values.map((v, i) => [
      pad + i * step,
      pad + (height - pad * 2) * (1 - (v - min) / (max - min)),
    ])
    const line = xy
      .map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`)
      .join(' ')
    const base = pad + (height - pad * 2) * (1 - (0 - min) / (max - min))
    const fill = xy.length
      ? `${line} L${xy[xy.length - 1][0].toFixed(1)},${base.toFixed(1)} L${xy[0][0].toFixed(1)},${base.toFixed(1)} Z`
      : ''
    return { xy, line, fill, step }
  }, [points, width, height])

  // Sem forma para mostrar (um ponto só, ou tudo zero): nada no lugar
  if (points.length < 2 || points.every((p) => p.value === 0)) return null

  const last = points.length - 1
  const shown = hover ?? last
  const color = TONE[tone].fill
  const first = points[0]
  const summary = `${label}: de ${format(first.value)} (${first.label}) a ${format(points[last].value)} (${points[last].label}); máximo ${format(Math.max(...points.map((p) => p.value)))}`

  const pick = (clientX: number) => {
    const r = box.current?.getBoundingClientRect()
    if (!r) return
    const x = ((clientX - r.left) / r.width) * width
    setHover(
      Math.max(0, Math.min(last, Math.round((x - pad) / (geometry.step || 1)))),
    )
  }

  return (
    <span className={cn('relative inline-flex', className)}>
      <svg
        ref={box}
        role="img"
        aria-label={summary}
        tabIndex={0}
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="overflow-visible outline-none focus-visible:ring-2 focus-visible:ring-gray-900 rounded-sm"
        onPointerMove={(e) => pick(e.clientX)}
        onPointerLeave={() => setHover(null)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft')
            setHover((h) => Math.max(0, (h ?? last) - 1))
          if (e.key === 'ArrowRight')
            setHover((h) => Math.min(last, (h ?? last) + 1))
        }}
        onBlur={() => setHover(null)}
      >
        {area && (
          <>
            <defs>
              <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.16} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <path
              d={geometry.fill}
              fill={`url(#${gradient})`}
              className="animate-page-in [animation-delay:var(--duration-slow)]"
            />
          </>
        )}
        <path
          d={geometry.line}
          pathLength={1}
          strokeDasharray={1}
          className="animate-draw-line"
          fill="none"
          stroke="var(--gray-400)"
          strokeWidth={1.5}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {hover !== null && (
          <line
            x1={geometry.xy[hover][0]}
            x2={geometry.xy[hover][0]}
            y1={0}
            y2={height}
            stroke="var(--gray-300)"
            strokeWidth={1}
          />
        )}
        {/* Período atual (ou o apontado) com anel da superfície, para não
            se misturar à linha */}
        <circle
          className={cn(
            hover === null &&
              'animate-page-in [animation-delay:var(--duration-slower)]',
          )}
          cx={geometry.xy[shown][0]}
          cy={geometry.xy[shown][1]}
          r={3.5}
          fill={hover === null ? color : 'var(--gray-900)'}
          stroke="var(--surface)"
          strokeWidth={1.5}
        />
      </svg>
      {hover !== null && (
        <span
          role="presentation"
          className="pointer-events-none absolute bottom-full z-10 mb-1 -translate-x-1/2 whitespace-nowrap rounded bg-gray-900 px-1.5 py-0.5 text-xs text-white shadow-md tabular-nums dark:text-gray-25"
          style={{ left: `${(geometry.xy[hover][0] / width) * 100}%` }}
        >
          {points[hover].label}: {format(points[hover].value)}
        </span>
      )}
    </span>
  )
}

type MeterBarProps = {
  value: number
  max: number
  /** Nome acessível, com o valor por extenso ("Usado: 3,2 GB de 10 GB") */
  label: string
  tone?: Tone
  /** 4 px em linhas densas, 8 px quando a barra está sozinha */
  size?: 'sm' | 'md'
  /** Uma referência na mesma escala (o mínimo do estoque, a meta): traço
      vertical em cinza escuro sobre a barra */
  marker?: number
  className?: string
}

export function MeterBar({
  value,
  max,
  label,
  tone = 'brand',
  size = 'sm',
  marker,
  className,
}: MeterBarProps) {
  const share = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0
  const markAt =
    marker !== undefined && max > 0
      ? Math.max(0, Math.min(1, marker / max))
      : null
  const { fill, track } = TONE[tone]
  return (
    <span
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className={cn(
        'relative block w-full rounded-full',
        size === 'sm' ? 'h-1' : 'h-2',
        className,
      )}
      style={{ backgroundColor: track }}
    >
      <span
        // Chega crescendo do zero (grow-x) e, na troca de período, anda
        // até o valor novo: o número ganha forma em vez de pular
        className="block h-full origin-left animate-grow-x rounded-full transition-[width] duration-slower ease-decelerate-max"
        style={{
          width: `${share * 100}%`,
          backgroundColor: share > 0 ? fill : 'transparent',
        }}
      />
      {markAt !== null && (
        <span
          aria-hidden
          className="absolute -top-1 -bottom-1 w-0.5 -translate-x-1/2 rounded-full bg-gray-900 ring-2 ring-white"
          style={{ left: `${markAt * 100}%` }}
        />
      )}
    </span>
  )
}

export type StackSegment = { value: number; tone: Tone; label: string }

type StackMeterProps = {
  segments: StackSegment[]
  /** Fim da escala; sem ele, a soma dos segmentos */
  max?: number
  /** Referência na escala (o limite): traço vertical sobre a barra */
  marker?: number
  label: string
  className?: string
}

// Um todo dividido em partes, fino (8 px), com 2 px de superfície entre as
// partes e as pontas redondas; a legenda com os valores fica com quem usa
export function StackMeter({
  segments,
  max,
  marker,
  label,
  className,
}: StackMeterProps) {
  const total = segments.reduce((sum, item) => sum + Math.max(0, item.value), 0)
  const scale = Math.max(max ?? 0, total, marker ?? 0)
  if (scale <= 0) return null
  const markAt = marker !== undefined ? Math.min(1, marker / scale) : null
  return (
    <span
      role="img"
      aria-label={label}
      className={cn('relative flex h-2 w-full gap-0.5', className)}
    >
      {segments
        .filter((item) => item.value > 0)
        .map((item) => (
          <span
            key={item.label}
            title={item.label}
            className="h-full origin-left animate-grow-x rounded-full first:rounded-l-full last:rounded-r-full"
            style={{
              width: `${(item.value / scale) * 100}%`,
              backgroundColor: TONE[item.tone].fill,
            }}
          />
        ))}
      <span
        className="h-full flex-1 rounded-full"
        style={{ backgroundColor: 'var(--gray-200)' }}
      />
      {markAt !== null && (
        <span
          aria-hidden
          className="absolute -top-1 -bottom-1 w-0.5 -translate-x-1/2 rounded-full bg-gray-900 ring-2 ring-white"
          style={{ left: `${markAt * 100}%` }}
        />
      )}
    </span>
  )
}
