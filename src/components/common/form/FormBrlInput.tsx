import type { ReactNode } from 'react'
// UI
import { RequiredMark } from '@/components/ui/label'
import {
  FormItem,
  FormField,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'

// Libs
import { cn, smallValueDigits } from '@/lib/utils'
import { HTMLInputTypeAttribute, useState } from 'react'
import { useFormContext } from 'react-hook-form'

// Types
import { type Path, type FieldValues } from 'react-hook-form'

interface Props<T extends FieldValues>
  extends React.InputHTMLAttributes<HTMLInputElement> {
  name: Path<T>
  label?: string
  labelSuffix?: ReactNode
  requiredMark?: boolean
  placeholder?: string
  startAdornment?: JSX.Element
  endAdornment?: JSX.Element
  width?: string
  type?: HTMLInputTypeAttribute | undefined
  className?: string
  additionalOnChange?: (value: number | null) => void
  formatValue?: (value: number) => number
  // Preço unitário: o valor pequeno com fração de centavo mostra três casas
  showFraction?: boolean
}

// Função para formatar o valor como moeda BRL
// O valor pequeno com fração de centavo (o preço da tabela de valores, R$
// 0,109) aparece com três casas, como no resto do sistema (Maicol,
// 19/12/2026). Só fora da digitação: com o campo em foco valem as duas casas,
// que é como a digitação conta os centavos
function formatCurrency(value: number, precise = false): string {
  return (value / 100).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    ...(precise ? smallValueDigits(value) : {}),
  })
}

// Função para desformatar o valor de moeda para centavos
function parseCurrency(value: string): number {
  const numericValue = value.replace(/\D/g, '')
  return parseInt(numericValue, 10) || 0
}

export function FormBrlInput<T extends FieldValues>({
  name,
  label,
  labelSuffix,
  requiredMark,
  placeholder = label,
  startAdornment,
  endAdornment,
  width = 'flex-[1_0_100px]',
  className,
  additionalOnChange,
  formatValue,
  showFraction = false,
  ...props
}: Props<T>) {
  const { control } = useFormContext()
  const [focused, setFocused] = useState(false)

  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => {
        const displayValue = formatValue
          ? formatValue(field.value || 0)
          : field.value || 0

        return (
          <FormItem className={cn('flex flex-col', width)}>
            {label ? (
              <FormLabel>
                {label}
                {requiredMark ? <RequiredMark /> : null}
                {labelSuffix ? (
                  <span className="ml-1 inline-flex align-middle">
                    {labelSuffix}
                  </span>
                ) : null}
              </FormLabel>
            ) : null}
            <FormControl>
              <Input
                placeholder={placeholder}
                startAdornment={startAdornment}
                endAdornment={endAdornment}
                value={formatCurrency(displayValue, showFraction && !focused)}
                onChange={(e) => {
                  if (props.disabled) return

                  const value = e.target.value
                  const parsedValue = parseCurrency(value)
                  field.onChange(parsedValue)
                  additionalOnChange?.(parsedValue)
                }}
                className={className}
                inputMode="numeric"
                {...props}
                onFocus={(event) => {
                  setFocused(true)
                  props.onFocus?.(event)
                }}
                onBlur={(event) => {
                  setFocused(false)
                  props.onBlur?.(event)
                }}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )
      }}
    />
  )
}
