import * as React from 'react'

import { cn } from '@/lib/utils'

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          'flex min-h-[80px] w-full rounded border border-gray-300 bg-white px-2.5 py-1.5 text-sm max-md:text-base text-gray-900 placeholder:text-gray-500 focus-visible:outline-none border-b-gray-600 focus-visible:border-b-brand-500 focus-visible:shadow-[inset_0_-1px_0_0_var(--brand-500)] disabled:cursor-not-allowed disabled:opacity-50 transition-[color,background-color,border-color,box-shadow,opacity] duration-normal ease-easy-ease',
          className,
        )}
        ref={ref}
        autoComplete="off"
        {...props}
      />
    )
  },
)
Textarea.displayName = 'Textarea'

export { Textarea }
