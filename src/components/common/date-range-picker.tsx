'use client'

import * as React from 'react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { IconCalendarMonth as CalendarIcon } from '@tabler/icons-react'
import { Icon } from '@/components/ui/icon'
import { DateRange } from 'react-day-picker'

import { cn } from '@/lib/utils'
import { Calendar, CalendarProps } from '@/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

export interface DateRangePickerProps {
  label?: string
  value?: DateRange
  onChange?: (date?: DateRange) => void
  disabled?: boolean
  placeholder?: string
  className?: string
  calendarProps?: Omit<CalendarProps, 'mode' | 'selected' | 'onSelect'>
}

export function DateRangePicker({
  label,
  value,
  onChange,
  disabled = false,
  placeholder = 'Selecione um período',
  className,
  calendarProps,
}: DateRangePickerProps) {
  const [open, setOpen] = React.useState(false)

  return (
    <div
      className={cn(
        'flex flex-col justify-start items-start w-full gap-1.5',
        className,
      )}
    >
      {label && (
        <label className="text-sm font-medium text-left text-gray-700">
          {label}
        </label>
      )}

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild disabled={disabled}>
          <button
            type="button"
            className={cn(
              'flex justify-between items-center w-full h-8 px-2.5 py-1 gap-2',
              'rounded border outline-none transition-all duration-normal',
              // Normal state
              'bg-white border-gray-300 border-b-gray-600',
              // Foco igual ao input: borda Brand/300 e anel Brand/50 (design.md §3.4)
              'focus-visible:border-b-brand-500 focus-visible:shadow-[inset_0_-1px_0_0_var(--brand-500)]',
              // Open State acts like focus if focus is lost but popover is open
              open &&
                !disabled &&
                'border-b-brand-500 shadow-[inset_0_-1px_0_0_var(--brand-500)]',
              // Text Color formatting
              value?.from ? 'text-gray-900' : 'text-gray-400',
              // Disabled state overrides
              disabled &&
                'disabled:bg-gray-50 disabled:cursor-not-allowed disabled:text-gray-400',
            )}
          >
            <span className="flex-grow text-sm text-left truncate">
              {value?.from ? (
                value.to ? (
                  <>
                    {format(value.from, 'dd/MM/yyyy', { locale: ptBR })} -{' '}
                    {format(value.to, 'dd/MM/yyyy', { locale: ptBR })}
                  </>
                ) : (
                  format(value.from, 'dd/MM/yyyy', { locale: ptBR })
                )
              ) : (
                placeholder
              )}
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
            mode="range"
            initialFocus
            defaultMonth={value?.from}
            selected={value}
            onSelect={onChange}
            numberOfMonths={2}
            {...calendarProps}
          />
        </PopoverContent>
      </Popover>
    </div>
  )
}
