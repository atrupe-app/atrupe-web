'use client'

// O ícone e a cor de cada tipo de recurso da composição (design.md §6.10): os
// mesmos em botão, tabela de linhas, resumo por recurso e relatório. Quem
// precisar mostrar "máquina, material, mão de obra ou terceirizado" usa daqui,
// em vez de escolher ícone ou cor na tela. A cor identifica o tipo sem o texto
// (rodada de layout de 24/11/2026, item 2).

// Icons
import { IconTool, IconPackages, IconUsers } from '@tabler/icons-react'
import { IconOutsourced } from '@/assets/icons/pictogramas'

// Types
import type { ComponentType } from 'react'
import type { ResourceKind } from '@/app/(app-sidebar)/configuracoes/produtos/processos/types'

// Components
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

// Utils
import { ICON_SIZE } from '@/components/ui/icon'
import { cn } from '@/lib/utils'

// O que o ícone recebe: o mesmo contrato do Tabler, que o Button já usa
type IconLike = {
  size?: number | string
  stroke?: number | string
  className?: string
}

// O tipo de recurso se reconhece pela cor (pedido do Maicol, rodada de
// 24/11/2026, item 2) sem competir com a cor do setor (crítica de layout de
// 25/11/2026): o tipo é sempre um quadrado SÓLIDO com o ícone branco, e o setor
// é sempre véu e contorno (cabeçalho tingido, chip com borda, marco da rota).
// As quatro cores são escuras e ficam a ΔE OKLab ≥ 0,088 de toda cor padrão de
// setor de produção, do verde da marca e entre si; o ícone branco passa de
// 11:1. O ícone da máquina (IconTool) segue provisório até haver um na
// biblioteca.
const kinds: {
  [key in ResourceKind]: { Icon: ComponentType<IconLike>; color: string }
} = {
  MACHINE: { Icon: IconTool, color: '#0F3072' }, // marinho
  MATERIAL: { Icon: IconPackages, color: '#543601' }, // terra; o ícone do menu Materiais
  LABOR: { Icon: IconUsers, color: '#033E3E' }, // petróleo
  OUTSOURCED: { Icon: IconOutsourced, color: '#531182' }, // roxo; o ícone do setor Terceirizado
}

export const resourceKindColor = (kind: ResourceKind) => kinds[kind].color

// A ordem fixa dos tipos em toda lista, botão e selo
export const RESOURCE_KIND_ORDER: ResourceKind[] = [
  'MACHINE',
  'MATERIAL',
  'LABOR',
  'OUTSOURCED',
]

// Só o desenho, na cor do texto em volta (para quem precisa do ícone solto)
export function ResourceKindIcon({
  kind,
  size = 16,
  ...rest
}: { kind: ResourceKind } & IconLike) {
  const { Icon } = kinds[kind]
  return <Icon size={size} {...rest} />
}

// O quadrado sólido na cor do tipo, com o ícone branco: a marca do tipo em
// todo lugar. No escuro, um anel claro separa o quadrado do fundo
const swatchSizes = {
  sm: { box: 'size-4 rounded', icon: 11 },
  md: { box: 'size-5 rounded-md', icon: 13 },
  lg: { box: 'size-6 rounded-md', icon: ICON_SIZE.sm },
  // O dos botões de acrescentar recurso (30/12/2026): quadrado de 28 px
  xl: { box: 'size-7 rounded', icon: 16 },
}

// O pictograma do terceirizado tem mais margem em volta que os do Tabler:
// no quadrado grande ele entra um pouco maior, para pesar igual aos outros
const XL_OUTSOURCED_ICON = 21

export function ResourceKindSwatch({
  kind,
  size = 'md',
  className,
}: {
  kind: ResourceKind
  size?: keyof typeof swatchSizes
  className?: string
}) {
  const { Icon, color } = kinds[kind]
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center text-white dark:ring-1 dark:ring-[rgba(255,255,255,0.3)]',
        swatchSizes[size].box,
        className,
      )}
      style={{ backgroundColor: color }}
    >
      <Icon
        size={
          size === 'xl' && kind === 'OUTSOURCED'
            ? XL_OUTSOURCED_ICON
            : swatchSizes[size].icon
        }
      />
    </span>
  )
}

// Para o `LeftIcon` do Button: o quadrado do tipo
const bound = (kind: ResourceKind) => {
  const Bound = (props: IconLike) => (
    <ResourceKindSwatch kind={kind} size="md" className={props.className} />
  )
  Bound.displayName = `ResourceKindSwatch.${kind}`
  return Bound
}

export const resourceKindIcon: { [key in ResourceKind]: React.ElementType } = {
  MACHINE: bound('MACHINE'),
  MATERIAL: bound('MATERIAL'),
  LABOR: bound('LABOR'),
  OUTSOURCED: bound('OUTSOURCED'),
}

// Rótulo com o quadrado do tipo, para as células e os selos com o nome
export function ResourceKindLabel({
  kind,
  label,
  className,
}: {
  kind: ResourceKind
  label: string
  className?: string
}) {
  return (
    <span className={cn('inline-flex items-center gap-1.5', className)}>
      <ResourceKindSwatch kind={kind} size="sm" />
      {label}
    </span>
  )
}

// Só o tipo: o quadrado, com o nome no tooltip (que abre também pelo
// teclado) e para o leitor de tela. Para tabelas em que o texto do tipo
// repetido em toda linha só ocupa espaço
export function ResourceKindTile({
  kind,
  label,
  className,
}: {
  kind: ResourceKind
  label: string
  className?: string
}) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            role="img"
            tabIndex={0}
            aria-label={label}
            className={cn(
              'inline-flex shrink-0 cursor-default rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-1',
              className,
            )}
          >
            <ResourceKindSwatch kind={kind} size="lg" />
          </span>
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
