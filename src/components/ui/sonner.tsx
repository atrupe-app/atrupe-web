'use client'

import { useTheme } from 'next-themes'
import { Toaster as Sonner } from 'sonner'

import {
  IconLoader,
  IconCircleXFilled,
  IconInfoCircleFilled,
  IconAlertTriangleFilled,
} from '@tabler/icons-react'
import { Icon } from '@/components/ui/icon'

import { cn } from '@/lib/utils'

type ToasterProps = React.ComponentProps<typeof Sonner>

// O "V" de concluído, que se desenha. Também usado fora do aviso, onde a
// ação precisa de um instante para ser notada (lista do setor, 26/12/2026)
export function SuccessMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={cn(
        'size-icon-sm animate-in text-success duration-normal ease-decelerate-max zoom-in-50 fade-in-0',
        className,
      )}
    >
      <circle cx="12" cy="12" r="10" fill="currentColor" />
      <path
        d="M7.5 12.5l3 3 6-6.5"
        fill="none"
        stroke="white"
        strokeWidth={2.25}
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        strokeDasharray={1}
        className="animate-draw-line [animation-delay:var(--duration-fast)] [animation-duration:var(--duration-slow)]"
      />
    </svg>
  )
}

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = 'system' } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps['theme']}
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            'group toast group-[.toaster]:bg-white dark:group-[.toaster]:bg-surface-raised group-[.toaster]:text-gray-900 group-[.toaster]:border-gray-200 group-[.toaster]:shadow-md',
          title: 'group-[.toast]:text-gray-900',
          description: 'group-[.toast]:text-gray-500',
          actionButton:
            'group-[.toast]:bg-gray-900 group-[.toast]:text-gray-50 dark:group-[.toast]:text-white',
          cancelButton:
            'group-[.toast]:bg-gray-100 group-[.toast]:text-gray-500',
        },
      }}
      {...props}
      icons={{
        loading: <Icon icon={IconLoader} size="sm" className="animate-spin" />,
        // O que deu certo comemora de leve (Fluent: "celebrate what they've
        // accomplished"): o círculo aparece e o ✓ se desenha
        success: <SuccessMark />,
        warning: (
          <Icon
            icon={IconAlertTriangleFilled}
            size="sm"
            className="text-warning"
          />
        ),
        error: (
          <Icon icon={IconCircleXFilled} size="sm" className="text-error" />
        ),
        info: (
          <Icon icon={IconInfoCircleFilled} size="sm" className="text-blue" />
        ),
      }}
      expand={true}
      visibleToasts={3}
    />
  )
}

export { Toaster }
