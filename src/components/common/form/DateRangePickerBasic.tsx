'use client'

import { useEffect, useState } from 'react'
import type { DateRange } from 'react-day-picker'

// UI
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Input } from '@/components/ui/input-uncontrolled'
import { Label } from '@/components/ui/label'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

// Libs
import { cn } from '@/lib/utils'

import { IconCalendarWeek } from '@tabler/icons-react'
import { toast } from 'sonner'

function formatDate(date: Date | undefined) {
  if (!date) {
    return ''
  }

  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function formatDateRange(from: Date | undefined, to: Date | undefined) {
  if (!from && !to) {
    return ''
  }
  if (from && !to) {
    return formatDate(from)
  }
  if (!from && to) {
    return formatDate(to)
  }
  return `${formatDate(from)} - ${formatDate(to)}`
}

function isValidDate(date: Date | undefined) {
  if (!date) {
    return false
  }
  return !isNaN(date.getTime())
}

// Uma data digitada: 01/01/2027, 1-1-27, 01.01.2027 ou 01012027
const TYPED_DATE =
  /(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})|(\d{2})(\d{2})(\d{4})/g

function toDate(match: RegExpMatchArray): Date | null {
  const [day, month, rawYear] = (
    match[1] ? match.slice(1, 4) : match.slice(4, 7)
  ).map((part) => parseInt(part, 10))
  const year = rawYear < 100 ? 2000 + rawYear : rawYear
  const date = new Date(year, month - 1, day, 12, 0, 0, 0)
  // 31/02 não vira 03/03: o dia que não existe não é data
  return isValidDate(date) &&
    date.getDate() === day &&
    date.getMonth() === month - 1
    ? date
    : null
}

// As duas primeiras datas do texto, com qualquer coisa entre elas: " - ",
// "-", " a ", " até " (23/12/2026: sem os espaços em volta do traço o campo
// mostrava as datas e não filtrava, sem avisar). Uma data só é a inicial
function parseDateRange(value: string): { from: Date | null; to: Date | null } {
  const dates = Array.from(value.matchAll(TYPED_DATE)).map(toDate)
  if (!dates.length || dates.slice(0, 2).some((date) => !date)) {
    return { from: null, to: null }
  }
  return { from: dates[0], to: dates[1] ?? null }
}

interface Props {
  name?: string
  label?: string
  placeholder?: string
  className?: string
  disabled?: boolean
  value?: DateRange
  onChange?: (value: DateRange | undefined) => void
}

export function DateRangePickerBasic({
  name,
  label = 'Período',
  placeholder = 'Selecione um período',
  className,
  disabled,
  value: externalValue,
  onChange,
}: Props) {
  const [open, setOpen] = useState(false)
  const [internalRange, setInternalRange] = useState<DateRange | undefined>(
    externalValue,
  )

  const [month, setMonth] = useState<Date | undefined>(
    externalValue?.from || externalValue?.to,
  )
  const [inputValue, setInputValue] = useState(
    formatDateRange(externalValue?.from, externalValue?.to),
  )

  useEffect(() => {
    setInputValue(formatDateRange(externalValue?.from, externalValue?.to))
    setInternalRange(externalValue)
    if (externalValue?.from || externalValue?.to) {
      setMonth(externalValue.from || externalValue.to)
    }
  }, [externalValue])

  const handleInputChange = (value: string) => {
    setInputValue(value)
  }

  const handleInputBlur = (inputVal: string) => {
    const parsedRange = parseDateRange(inputVal)

    if (parsedRange.from || parsedRange.to) {
      // Digitadas ao contrário, valem na ordem certa
      const [first, second] =
        parsedRange.from && parsedRange.to && parsedRange.from > parsedRange.to
          ? [parsedRange.to, parsedRange.from]
          : [parsedRange.from, parsedRange.to]
      const dateRange: DateRange = {
        from: first || undefined,
        to: second || undefined,
      }
      onChange?.(dateRange)
      setMonth(parsedRange.from || parsedRange.to || undefined)
      setInputValue(formatDateRange(dateRange.from, dateRange.to))
    } else if (inputVal.trim() === '') {
      onChange?.(undefined)
      setInputValue('')
    } else {
      // O que não é data não fica no campo como se tivesse filtrado
      toast.error(
        'Não entendi o período. Digite as duas datas, como 01/01/2027 - 31/01/2027.',
      )
      setInputValue(formatDateRange(externalValue?.from, externalValue?.to))
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const inputVal = (e.target as HTMLInputElement).value
      handleInputBlur(inputVal)
    }
  }

  const handlePopoverOpenChange = (isOpen: boolean) => {
    setOpen(isOpen)
    if (isOpen) {
      // Ao abrir, reseta o range interno para começar uma nova seleção
      setInternalRange(undefined)
    }
  }

  const handleCalendarSelect = (range: DateRange | undefined) => {
    if (!range) {
      setInternalRange(undefined)
      setInputValue('')
      return
    }

    // Se já temos from e to, ou se estamos começando uma nova seleção
    if (range.from && !range.to) {
      // Primeiro clique - limpa o input e armazena a primeira data
      setInternalRange(range)
      setInputValue(formatDate(range.from))
      setMonth(range.from)
    } else if (range.from && range.to) {
      // Segundo clique - organiza as datas e dispara o onChange
      const from = range.from < range.to ? range.from : range.to
      const to = range.from < range.to ? range.to : range.from

      const sortedRange: DateRange = { from, to }

      setInternalRange(sortedRange)
      setInputValue(formatDateRange(from, to))
      setMonth(from)
      onChange?.(sortedRange)
      setOpen(false)
    }
  }

  return (
    <div className={cn('flex flex-col', className)}>
      {label ? <Label className="mb-2">{label}</Label> : null}
      <div className="relative flex gap-2">
        <Input
          name={name}
          value={inputValue}
          placeholder={placeholder}
          className="pr-10"
          onChange={(e) => handleInputChange(e.target.value)}
          onBlur={(e) => handleInputBlur(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
        />
        <Popover open={open} onOpenChange={handlePopoverOpenChange}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              size="iconSm"
              variant="neutralGhost"
              className="absolute top-1/2 right-2 size-6 -translate-y-1/2"
              RightIcon={IconCalendarWeek}
              disabled={disabled}
            >
              <span className="sr-only">Selecionar período</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent
            className="w-auto overflow-hidden p-0"
            align="end"
            alignOffset={-8}
            sideOffset={12}
            avoidCollisions={false}
          >
            <Calendar
              mode="range"
              selected={internalRange}
              captionLayout="dropdown"
              month={month}
              onMonthChange={setMonth}
              onSelect={handleCalendarSelect}
            />
          </PopoverContent>
        </Popover>
      </div>
    </div>
  )
}
