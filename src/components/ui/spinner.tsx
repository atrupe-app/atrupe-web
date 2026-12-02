// Icon Imports
import { IconLoader2 as LoaderCircle } from '@tabler/icons-react'

// Lib Imports
import { cn } from '@/lib/utils'

export function Spinner({ classname }: { classname?: string }) {
  return (
    <LoaderCircle aria-hidden className={cn('mr-2 animate-spin', classname)} />
  )
}

/** Spinner com a mensagem do que está acontecendo, anunciada ao leitor de tela. */
export function LoadingMessage({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn('flex items-center gap-2 text-sm text-gray-600', className)}
    >
      <Spinner classname="mr-0 size-4 shrink-0" />
      <span>{children}</span>
    </div>
  )
}

/** Cobre uma área (imagem, caixa de envio) enquanto ela carrega. */
export const LOADING_OVERLAY =
  'absolute inset-0 z-10 justify-center rounded-lg bg-white/80 dark:bg-gray-100/80'
