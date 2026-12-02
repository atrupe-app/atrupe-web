import {
  AvatarImage,
  AvatarFallback,
  Avatar as ShadcnAvatar,
} from './ui/avatar'

import { cva, type VariantProps } from 'class-variance-authority'
import * as React from 'react'
import * as AvatarPrimitive from '@radix-ui/react-avatar'
import { cn, getInitials } from '@/lib/utils'

// As iniciais em -700 sobre o fundo -50: com -300 o contraste era 1,8:1
// (axe, crítica de layout de 25/11/2026)
const avatarVariants = cva(
  'relative flex shrink-0 overflow-hidden rounded-full',
  {
    variants: {
      variant: {
        default: 'bg-brand-50 text-brand-700',
        warning: 'bg-warning-50 text-warning-700',
        error: 'bg-error-50 text-error-700',
        success: 'bg-success-50 text-success-700',
        info: 'bg-info-50 text-info-700',
      },
      size: {
        xs: 'h-8 w-8',
        sm: 'h-12 w-12',
        md: 'h-14 w-14',
        lg: 'h-16 w-16',
        xl: 'h-20 w-20',
      },
    },
    defaultVariants: {
      size: 'md',
      variant: 'default',
    },
  },
)

export interface AvatarProps
  extends React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Root>,
    VariantProps<typeof avatarVariants> {
  url: string
  name: string
}

const Avatar = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Root>,
  AvatarProps
>(({ className, size, url, name, variant, ...props }, ref) => (
  <ShadcnAvatar
    ref={ref}
    className={cn(avatarVariants({ size, variant, className }))}
    {...props}
  >
    {/* Sem foto, nada de <img src="">: o navegador desenhava o nome como
        imagem quebrada por cima das iniciais */}
    {url ? <AvatarImage src={url} alt={name} className="object-cover" /> : null}
    <AvatarFallback>{getInitials(name)}</AvatarFallback>
  </ShadcnAvatar>
))
Avatar.displayName = AvatarPrimitive.Root.displayName

export { Avatar, avatarVariants }
