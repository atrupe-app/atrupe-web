'use client'

import * as React from 'react'
import * as LabelPrimitive from '@radix-ui/react-label'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

// `block` (20/11/2026): em linha, o rótulo pegava a altura de linha do bloco
// de fora e o campo descia 4px em relação ao vizinho de lista de opções
// (Nova conta, Novo gerenciador). Quem precisa de flex passa no className
const labelVariants = cva(
  'block type-label peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
)

// O asterisco do campo obrigatório, para o rótulo montado à mão
const RequiredMark = () => (
  <span aria-hidden="true" className="ml-0.5 text-error-600">
    *
  </span>
)

const Label = React.forwardRef<
  React.ElementRef<typeof LabelPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root> &
    VariantProps<typeof labelVariants> & {
      // Campo que impede salvar quando vazio (18/12/2026): leva o asterisco.
      // Fica fora do texto para não ir junto para o placeholder
      requiredMark?: boolean
    }
>(({ className, requiredMark, children, ...props }, ref) => (
  <LabelPrimitive.Root
    ref={ref}
    className={cn(labelVariants(), className)}
    {...props}
  >
    {children}
    {requiredMark ? <RequiredMark /> : null}
  </LabelPrimitive.Root>
))
Label.displayName = LabelPrimitive.Root.displayName

export { Label, RequiredMark }
