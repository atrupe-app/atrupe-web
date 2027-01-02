// UI component Imports
import {
  FormItem,
  FormField,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'

// Lib Imports
import { cn } from '@/lib/utils'
import { HTMLInputTypeAttribute } from 'react'

// Type Imports
import {
  type Path,
  type Control,
  type FieldValues,
  useFormContext,
} from 'react-hook-form'

// Third-party Imports
import { NumericFormat } from 'react-number-format'
import { LinearMeter } from './LinearMeter'

interface Props<T extends FieldValues>
  extends React.InputHTMLAttributes<HTMLInputElement> {
  control: Control<T>
  name: Path<T>
  label?: string
  placeholder?: string
  width?: string
  type?: HTMLInputTypeAttribute | undefined
  className?: string
  index?: number
  onHasChanged?: () => void
  defaultUnit?: string
  getUnitAbbreviation?: (code: string) => string
  belowMinimum?: boolean
  // O total escrito como texto, e não num campo que não se preenche
  totalAsText?: boolean
}

export function SquareMeters<T extends FieldValues>({
  name,
  label,
  control,
  placeholder = label,
  width = 'flex-[1_0_100px]',
  className,
  index,
  onHasChanged,
  defaultUnit = 'MT',
  getUnitAbbreviation = (code) => code.toLowerCase(),
  belowMinimum = false,
  totalAsText = false,
  ...props
}: Props<T>) {
  const { watch } = useFormContext()

  // Função para obter o número de casas decimais baseado na unidade
  const getDecimalPlaces = (unit: string) => {
    switch (unit) {
      case 'MM':
        return 3
      case 'CM':
        return 1
      case 'MT':
        return 0
      default:
        return 3
    }
  }

  // Calcular valores de largura e altura (em milímetros do banco)
  const widthValue = watch(`items[${index}].width`) ?? 0
  const heightValue = watch(`items[${index}].height`) ?? 0
  const quantity = watch(`items[${index}].quantity`) ?? 1
  const productQuantity = watch('quantity') ?? 1
  const items = watch('items') ?? []

  // Para produto simples (apenas 1 item): multiplicar apenas pela quantidade
  // Para produto composto (múltiplos itens): multiplicar por ambas as quantidades
  const isSimpleProduct = items.length === 1

  // Calcular área em mm² (valores brutos) e multiplicar pela quantidade
  const areaInSquareMillimeters = widthValue * heightValue
  const totalAreaInSquareMillimeters = isSimpleProduct
    ? areaInSquareMillimeters * quantity
    : areaInSquareMillimeters * quantity * productQuantity

  // Converter apenas para exibição (mm² → m²)
  const totalAreaInSquareMeters = totalAreaInSquareMillimeters / 1_000_000

  // Sempre com casas: 0,3 × 0,3 m é 0,09 m², não "0 m²" (corrigido em
  // 27/10/2026)
  const totalText = totalAreaInSquareMeters
    ? `${totalAreaInSquareMeters.toLocaleString('pt-BR', {
        minimumFractionDigits: Math.max(2, getDecimalPlaces(defaultUnit)),
        maximumFractionDigits: 4,
      })} m²`
    : ''

  // Subcomponente para campo de número com rótulo
  const renderLinearMeter = (fieldName: string, label: string) => (
    <LinearMeter<T>
      control={control}
      name={fieldName as Path<T>}
      label={label}
      width="flex-[1_0_100px]"
      onHasChanged={onHasChanged}
      defaultUnit={defaultUnit}
      getUnitAbbreviation={getUnitAbbreviation}
      {...props}
    />
  )

  if (totalAsText) {
    return (
      <>
        {renderLinearMeter(`items[${index}].width`, 'Largura')}
        {renderLinearMeter(`items[${index}].height`, 'Altura')}
        {totalText && (
          <p className="-mt-2 w-full text-sm text-gray">
            {label}:{' '}
            <span
              className={cn(
                'font-medium',
                belowMinimum ? 'text-error-600' : 'text-gray-800',
              )}
            >
              {totalText}
            </span>
          </p>
        )}
      </>
    )
  }

  return (
    <>
      {renderLinearMeter(`items[${index}].width`, 'Largura')}
      {renderLinearMeter(`items[${index}].height`, 'Altura')}
      <FormField
        control={control}
        name={name}
        render={() => (
          <NumericFormat
            allowedDecimalSeparators={['.', ',']}
            customInput={() => (
              <FormItem className={cn('flex flex-col', width)}>
                {label && <FormLabel>{label}</FormLabel>}
                <FormControl>
                  <Input
                    disabled
                    placeholder={placeholder || label}
                    value={totalText}
                    className={cn(
                      className,
                      belowMinimum &&
                        'border-error-300 text-error-600 disabled:text-error-600',
                    )}
                    aria-invalid={belowMinimum || undefined}
                    onChange={onHasChanged}
                    inputMode="decimal"
                    {...props}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}
      />
    </>
  )
}
