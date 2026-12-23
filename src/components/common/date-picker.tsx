'use client'

import * as React from 'react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { IconCalendarMonth as CalendarIcon } from '@tabler/icons-react'
import { Icon } from '@/components/ui/icon'
import { Label } from '@/components/ui/label'

import { cn } from '@/lib/utils'
import { Calendar, CalendarProps } from '@/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

export interface DatePickerProps {
  label?: string
  value?: Date
  onChange?: (date?: Date) => void
  disabled?: boolean
  placeholder?: string
  className?: string
  calendarProps?: Omit<CalendarProps, 'mode' | 'selected' | 'onSelect'>
}

export function DatePicker({
  label,
  value,
  onChange,
  disabled = false,
  placeholder = 'Selecione uma data',
  className,
  calendarProps,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false)

  return (
    <div
      className={cn(
        'flex flex-col justify-start items-start w-full',
        className,
      )}
    >
      {label && <Label className="mb-2">{label}</Label>}

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild disabled={disabled}>
          <button
            type="button"
            className={cn(
              // Mesma altura e texto dos outros campos (22/12/2026)
              'flex justify-between items-center w-full h-[var(--campo-h)] px-2.5 py-1 gap-2',
              'rounded border outline-none transition-all duration-normal',
              // Normal state
              'bg-white border-gray-300 border-b-gray-600',
              // Foco igual ao input: borda Brand/300 e anel Brand/50 (design.md §3.4)
              // Foco do Fluent 2: sublinhado de 2 px na cor da marca
              'focus-visible:border-b-brand-500 focus-visible:shadow-[inset_0_-1px_0_0_var(--brand-500)]',
              // Open State acts like focus if focus is lost but popover is open
              open &&
                !disabled &&
                'border-b-brand-500 shadow-[inset_0_-1px_0_0_var(--brand-500)]',
              // Text Color formatting
              value ? 'text-gray-900' : 'text-gray-400',
              // Disabled state overrides
              disabled &&
                'disabled:bg-gray-50 disabled:cursor-not-allowed disabled:text-gray-400',
            )}
          >
            <span className="flex-grow text-base md:text-[length:var(--campo-texto)] text-left truncate">
              {value
                ? format(value, 'dd/MM/yyyy', { locale: ptBR })
                : placeholder}
            </span>
            <Icon
              icon={CalendarIcon}
              size="md"
              className={cn(
                'flex-shrink-0',
                disabled ? 'text-gray-400' : 'text-gray',
              )}
            />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={value}
            onSelect={(date) => {
              onChange?.(date)
              setOpen(false)
            }}
            initialFocus
            {...calendarProps}
          />
        </PopoverContent>
      </Popover>
    </div>
  )
}
