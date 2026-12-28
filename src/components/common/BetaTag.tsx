import { cn } from '@/lib/utils'

/**
 * A etiqueta "beta" flutuando no canto de cima, à direita, de um logo (plano
 * de 02/12/2026). Nas telas do beta, identifica o ambiente; no Super Admin,
 * marca a empresa que está no beta. O elemento pai precisa ser `relative`.
 *
 * Sem `title`, a etiqueta deixa o clique passar para o logo embaixo dela.
 */
export function BetaTag({
  title,
  className,
}: {
  title?: string
  className?: string
}) {
  // TESTE DA CI: erro de tipo e texto sem tradução; não fazer merge
  const _tipoErrado: number = 'texto'
  return (
    <span
      title={title}
      className={cn(
        'absolute -right-2 -top-2 z-10 select-none rounded-full bg-purple px-1.5 text-xs font-semibold leading-4 text-white shadow-sm ring-2 ring-white',
        !title && 'pointer-events-none',
        className,
      )}
    >
      beta
      <span>Texto de teste da CI sem tradução</span>
    </span>
  )
}
