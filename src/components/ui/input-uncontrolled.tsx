import * as React from 'react'

import { cn } from '@/lib/utils'

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  startAdornment?: JSX.Element
  endAdornment?: JSX.Element
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, startAdornment, endAdornment, ...props }, ref) => {
    const hasAdornment = Boolean(startAdornment) || Boolean(endAdornment)

    if (hasAdornment)
      return (
        <div
          className={cn(
            'flex items-center justify-center h-[var(--campo-h)] rounded border text-[length:var(--campo-texto)] border-gray-300 border-b-gray-600 bg-white focus-within:border-b-brand-500 focus-within:shadow-[inset_0_-1px_0_0_var(--brand-500)] data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-50 overflow-hidden',
            className,
          )}
          data-disabled={props.disabled}
        >
          {startAdornment && (
            <div
              className={cn(
                'flex pt-px items-center justify-center text-gray pl-3.5',
              )}
            >
              {startAdornment}
            </div>
          )}
          <input
            type={type}
            className={cn(
              'flex h-full w-full rounded-md bg-transparent px-2 file:bg-transparent file:text-sm file:font-medium placeholder:text-gray-400 shadow-none outline-none border-none focus-visible:outline-none focus-visible:border-none focus-visible:shadow-none',
            )}
            ref={ref}
            autoComplete="off"
            {...props}
          />
          {endAdornment && (
            <div
              className={cn(
                'flex pt-px items-center justify-center text-gray pr-3.5',
              )}
            >
              {endAdornment}
            </div>
          )}
        </div>
      )

    return (
      <input
        type={type}
        className={cn(
          'flex h-[var(--campo-h)] w-full rounded border border-gray-300 bg-white px-2.5 py-1 text-[length:var(--campo-texto)] text-gray-900 file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-gray-500 focus-visible:outline-none border-b-gray-600 focus-visible:border-b-brand-500 focus-visible:shadow-[inset_0_-1px_0_0_var(--brand-500)] disabled:cursor-not-allowed disabled:opacity-50',
          className,
        )}
        ref={ref}
        autoComplete="off"
        {...props}
      />
    )
  },
)
Input.displayName = 'Input'

export { Input }
