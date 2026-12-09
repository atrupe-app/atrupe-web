// As ilustrações dos cartões da caixa de aceite (desenho do Maicol,
// 09/12/2026): uma miniatura da tela de cada recurso, desenhada em HTML, sem
// imagem. O cartão acha a sua pelo título da mudança, como o Super Admin o
// gravou na novidade; um título sem miniatura mostra o ícone do tipo.

import type { ReactNode } from 'react'
import {
  IconArrowDownRight,
  IconCircleCheck,
  IconMoon,
  IconSparkles,
  IconSun,
  IconTrendingUp,
} from '@tabler/icons-react'

import { cn } from '@/lib/utils'
import type { ReleaseItemKind } from '@/hooks/queries/useReleaseNotes'

/** A moldura de toda miniatura: uma janelinha branca de 88 px. */
function Frame({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return (
    <div
      aria-hidden
      className={cn(
        'relative h-[88px] select-none overflow-hidden rounded-lg bg-white text-[10px] leading-3 shadow-sm ring-1 ring-[#e0e0e0]',
        className,
      )}
    >
      {children}
    </div>
  )
}

function Label({ children }: { children: ReactNode }) {
  return <span className="font-semibold text-[#424242]">{children}</span>
}

function Line({ className }: { className?: string }) {
  return (
    <span className={cn('block h-1.5 rounded-full bg-[#e0e0e0]', className)} />
  )
}

function BrandColors() {
  return (
    <Frame className="flex items-center justify-between px-5">
      <div className="flex items-center gap-3">
        {['#ef4123', '#099260', '#175cd3', '#7a5af8'].map((color, index) => (
          <span
            key={color}
            className={cn(
              'size-7 rounded-full',
              index === 0 && 'ring-2 ring-[#ef4123] ring-offset-2',
            )}
            style={{ background: color }}
          />
        ))}
      </div>
      <div className="flex rounded-full bg-[#efefef] p-0.5">
        <span className="grid size-7 place-items-center rounded-full bg-white text-[#242424] shadow-sm">
          <IconSun size={15} stroke={2} />
        </span>
        <span className="grid size-7 place-items-center rounded-full text-[#707070]">
          <IconMoon size={15} stroke={2} />
        </span>
      </div>
    </Frame>
  )
}

function SalesGoal() {
  return (
    <Frame className="px-4 pt-3">
      <div className="flex items-center justify-between">
        <Label>Meta do mês</Label>
        <span className="inline-flex items-center gap-1 text-[#707070]">
          <span className="size-1.5 rounded-full bg-[#ef4123]" />
          Vendido
        </span>
      </div>
      <svg
        viewBox="0 0 240 44"
        preserveAspectRatio="none"
        className="absolute inset-x-4 bottom-2.5 h-11 w-[calc(100%-32px)]"
      >
        {[6, 20, 34].map((y) => (
          <line
            key={y}
            x1="0"
            x2="240"
            y1={y}
            y2={y}
            stroke="#e0e0e0"
            strokeDasharray="2 3"
            vectorEffect="non-scaling-stroke"
          />
        ))}
        <polyline
          points="0,42 28,37 40,37 68,30 80,30 108,23 120,23 148,16 160,16 188,9 200,9 240,2"
          fill="none"
          stroke="#424242"
          strokeWidth="1.25"
          strokeDasharray="4 3"
          vectorEffect="non-scaling-stroke"
        />
        <polyline
          points="0,42 30,39 60,33 90,29 120,26 150,21"
          fill="none"
          stroke="#ef4123"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </Frame>
  )
}

function DeliverySchedule() {
  const days = [
    { day: 'Hoje', height: 22 },
    { day: 'Qui', height: 14 },
    { day: 'Sex', height: 30 },
    { day: 'Seg', height: 18 },
    { day: 'Ter', height: 10 },
  ]
  return (
    <Frame className="flex flex-col px-4 pb-2.5 pt-3">
      <div className="flex items-center justify-between">
        <Label>Entregas</Label>
        <span className="rounded-full bg-[#feeff1] px-1.5 py-0.5 font-semibold text-[#9f2449]">
          1 atrasada
        </span>
      </div>
      <div className="mt-auto flex items-end justify-between gap-3">
        {days.map(({ day, height }, index) => (
          <div key={day} className="flex flex-1 flex-col items-center gap-1">
            <span
              className={cn(
                'w-full max-w-[16px] rounded-t-[3px]',
                index === 0 ? 'bg-[#ef4123]' : 'bg-[#e0e0e0]',
              )}
              style={{ height }}
            />
            <span
              className={
                index === 0 ? 'font-semibold text-[#242424]' : 'text-[#707070]'
              }
            >
              {day}
            </span>
          </div>
        ))}
      </div>
    </Frame>
  )
}

function OutsourcedService() {
  return (
    <Frame className="flex flex-col justify-center gap-2 px-4">
      <div className="flex items-center gap-3">
        <Line className="w-24" />
        <Line className="ml-auto w-8" />
      </div>
      <div className="-mx-2 flex items-center gap-2 rounded-md bg-[#fdf0ed] px-2 py-1.5">
        <span className="rounded-full bg-white px-1.5 py-0.5 font-semibold text-[#b42d14] ring-1 ring-[#fcdcd3]">
          Terceirizado
        </span>
        <Line className="w-14 bg-[#fcdcd3]" />
        <Line className="ml-auto w-8 bg-[#fcdcd3]" />
      </div>
      <div className="flex items-center gap-1 text-[#707070]">
        <IconArrowDownRight size={12} stroke={2} />
        <span>
          gera{' '}
          <span className="font-semibold text-[#424242]">conta a pagar</span>
        </span>
      </div>
    </Frame>
  )
}

function SuggestedCategory() {
  return (
    <Frame className="flex flex-col justify-center gap-2 px-4">
      <div className="flex h-7 items-center rounded-md border border-[#d1d1d1] px-2 text-[11px] text-[#424242]">
        Compra de tinta
        <span className="ml-px h-3.5 w-px animate-pulse bg-[#242424] motion-reduce:animate-none" />
      </div>
      <div className="flex items-center gap-1.5">
        <span className="inline-flex items-center gap-1 rounded-full bg-[#fdf0ed] py-0.5 pl-1.5 pr-2 font-semibold text-[#b42d14] ring-1 ring-[#fcdcd3]">
          <IconSparkles size={11} stroke={2} />
          Matéria-prima
        </span>
        <span className="rounded-full bg-[#efefef] px-2 py-0.5 text-[#707070]">
          Insumos
        </span>
        <span className="rounded-full bg-[#efefef] px-2 py-0.5 text-[#707070]">
          Outros
        </span>
      </div>
    </Frame>
  )
}

function OrderFiles() {
  const files = [
    { type: 'PDF', color: 'bg-[#d53565]' },
    { type: 'AI', color: 'bg-[#b54708]' },
    { type: 'PNG', color: 'bg-[#175cd3]' },
  ]
  return (
    <Frame className="flex items-center gap-4 px-4">
      <div className="flex gap-2">
        {files.map(({ type, color }) => (
          <span
            key={type}
            className="relative flex h-11 w-9 items-end rounded-[5px] bg-[#f5f5f5] p-1 ring-1 ring-[#e0e0e0]"
          >
            <span className="absolute right-0 top-0 size-2.5 rounded-bl-[3px] bg-[#e0e0e0]" />
            <span
              className={cn(
                'rounded-[3px] px-1 py-px text-[8px] font-bold leading-[10px] text-white',
                color,
              )}
            >
              {type}
            </span>
          </span>
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex justify-between text-[#707070]">
          <span>O.S. 1042</span>
          <span>1 GB</span>
        </div>
        <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-[#efefef]">
          <span className="block h-full w-1/3 rounded-full bg-[#ef4123]" />
        </span>
      </div>
    </Frame>
  )
}

function Commission() {
  return (
    <Frame className="flex flex-col justify-center gap-2.5 px-4">
      <div className="flex w-fit rounded-md bg-[#efefef] p-0.5">
        <span className="rounded px-2 py-1 text-[#707070]">Vendido</span>
        <span className="rounded bg-white px-2 py-1 font-semibold text-[#242424] shadow-sm">
          Recebido
        </span>
      </div>
      <div className="flex flex-col gap-1.5">
        {['w-[78%]', 'w-[56%]', 'w-[34%]'].map((width, index) => (
          <span key={width} className="flex items-center gap-2">
            <span className="size-3 shrink-0 rounded-full bg-[#e0e0e0]" />
            <span
              className={cn(
                'h-1.5 rounded-full',
                index === 0 ? 'bg-[#ef4123]' : 'bg-[#e0e0e0]',
                width,
              )}
            />
          </span>
        ))}
      </div>
    </Frame>
  )
}

function Plans() {
  const plans = [
    { name: 'Lite', height: 14 },
    { name: 'Pro', height: 24 },
    { name: 'Elite', height: 34 },
    { name: 'Full', height: 44 },
  ]
  return (
    <Frame className="flex items-end justify-center gap-2 px-4 pb-2.5">
      {plans.map(({ name, height }, index) => {
        const last = index === plans.length - 1
        return (
          <div key={name} className="flex w-11 flex-col items-center gap-1">
            <span
              className={cn(
                'w-full rounded-t-[4px]',
                last ? 'bg-[#ef4123]' : 'bg-[#fcdcd3]',
              )}
              style={{ height }}
            />
            <span
              className={
                last ? 'font-semibold text-[#242424]' : 'text-[#707070]'
              }
            >
              {name}
            </span>
          </div>
        )
      })}
    </Frame>
  )
}

const KIND_ICON: Record<ReleaseItemKind, typeof IconSparkles> = {
  NEW: IconSparkles,
  IMPROVEMENT: IconTrendingUp,
  FIX: IconCircleCheck,
}

function KindIcon({ kind }: { kind: ReleaseItemKind }) {
  const Icon = KIND_ICON[kind] ?? IconSparkles
  return (
    <Frame className="grid place-items-center">
      <span className="grid size-12 place-items-center rounded-full bg-[#fdf0ed] text-[#d6361b] ring-1 ring-[#fcdcd3]">
        <Icon size={24} stroke={1.75} />
      </span>
    </Frame>
  )
}

/** O título comparado sem acento, caixa e pontuação. */
const normalize = (title: string) =>
  title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

const BY_TITLE: Record<string, () => JSX.Element> = {
  [normalize('Novo visual, com a cor da sua marca')]: BrandColors,
  [normalize('Painel de entrada com meta de vendas')]: SalesGoal,
  [normalize('Agenda de entrega')]: DeliverySchedule,
  [normalize('Terceirizado no orçamento')]: OutsourcedService,
  [normalize('Financeiro que sugere a categoria')]: SuggestedCategory,
  [normalize('Arquivos na ordem de serviço')]: OrderFiles,
  [normalize('Comissão do seu jeito')]: Commission,
  [normalize('Novos planos: Lite, Pro, Elite e Full')]: Plans,
}

/** A miniatura do recurso, pelo título; sem ela, o ícone do tipo. */
export function ReleaseMiniature({
  title,
  kind,
}: {
  title?: string | null
  kind: ReleaseItemKind
}) {
  const Miniature = title ? BY_TITLE[normalize(title)] : undefined
  return Miniature ? <Miniature /> : <KindIcon kind={kind} />
}
