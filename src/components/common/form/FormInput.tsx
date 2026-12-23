// React
import { RequiredMark } from '@/components/ui/label'
import { useState } from 'react'

// UI component Imports
import {
  FormItem,
  FormField,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'

// UI

// Form
import { useFormContext } from 'react-hook-form'

// Lib Imports
import { cn } from '@/lib/utils'

// Type Imports
import type { Path, FieldValues } from 'react-hook-form'

// Icons
import { IconEye, IconEyeOff } from '@tabler/icons-react'
import { ICON_SIZE } from '@/lib/icon-sizes'

interface Props<T extends FieldValues>
  extends React.InputHTMLAttributes<HTMLInputElement> {
  name: Path<T>
  label?: string
  // Vai depois do texto do rótulo (ex.: a marca de obrigatório com dica)
  labelSuffix?: React.ReactNode
  requiredMark?: boolean
  startAdornment?: JSX.Element
  endAdornment?: JSX.Element
  showPasswordToggle?: boolean
  width?: string
  additionalOnChange?: (value: string | number | null) => void
  formatValue?: (value: string | number | null) => string | number | null
}

export function FormInput<T extends FieldValues>({
  type,
  name,
  label,
  labelSuffix,
  requiredMark,
  startAdornment,
  endAdornment,
  showPasswordToggle = true,
  width = 'flex-[1_0_100px]',
  additionalOnChange,
  formatValue,
  ...props
}: Props<T>) {
  const { control, setError, clearErrors } = useFormContext()
  const [showPassword, setShowPassword] = useState(false)

  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => {
        const displayValue = formatValue
          ? formatValue(field.value)
          : field.value

        return (
          <FormItem className={cn('flex flex-col relative', width)}>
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
                type={type === 'password' && showPassword ? 'text' : type}
                startAdornment={startAdornment}
                // O olho da senha fica dentro da borda do campo, como adorno;
                // solto por cima, com fundo branco, ele cobria a linha de baixo
                endAdornment={
                  type === 'password' && showPasswordToggle ? (
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={
                        showPassword ? 'Esconder senha' : 'Mostrar senha'
                      }
                      className="-mr-2 grid size-6 place-items-center rounded text-gray-500 hover:text-gray-800"
                      tabIndex={-1}
                    >
                      {showPassword ? (
                        <IconEyeOff size={ICON_SIZE.sm} aria-hidden />
                      ) : (
                        <IconEye size={ICON_SIZE.sm} aria-hidden />
                      )}
                    </button>
                  ) : (
                    endAdornment
                  )
                }
                placeholder={label}
                autoComplete="off"
                {...field}
                value={displayValue ?? ''}
                {...props}
                onChange={(e) => {
                  let value

                  if (type === 'number') {
                    const valueNumber = Number(e.target.value)
                    const maxNumber = Number(props.max)

                    if (e.target.value === '') {
                      value = null
                    } else if (valueNumber > maxNumber) {
                      value = maxNumber
                      setError(name, {
                        type: 'max',
                        message: `Máximo permitido: ${maxNumber}`,
                      })
                    } else {
                      value = valueNumber
                      clearErrors(name)
                    }
                  } else {
                    value = e.target.value
                  }

                  field.onChange(value)
                  additionalOnChange?.(value)
                }}
                onBlur={(e) => {
                  field.onBlur()
                  props.onBlur?.(e)

                  if (
                    type !== 'password' &&
                    type !== 'number' &&
                    typeof e.target.value === 'string'
                  ) {
                    const trimmedValue = e.target.value.trim()
                    if (trimmedValue !== e.target.value) {
                      field.onChange(trimmedValue)
                      additionalOnChange?.(trimmedValue)
                    }
                  }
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
