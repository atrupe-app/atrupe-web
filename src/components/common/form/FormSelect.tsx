import type * as React from 'react'
import { Fragment } from 'react'
// UI component Imports
import {
  FormItem,
  FormField,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/components/ui/form'
import { Label, RequiredMark } from '@/components/ui/label'
import {
  Select,
  SelectItem,
  SelectValue,
  SelectGroup,
  SelectLabel,
  SelectSeparator,
  SelectContent,
  SelectTrigger,
} from '@/components/ui/select'

// Lib Imports
import { cn } from '@/lib/utils'

// Type Imports
import { type Path, useFormContext, type FieldValues } from 'react-hook-form'

export interface SelectOption {
  label: string | JSX.Element
  value: string
  /** Opção visível mas não selecionável — usada para sinalizar o que ainda
   *  não é suportado, em vez de esconder e deixar o usuário procurar. */
  disabled?: boolean
  /** O grupo da opção (20/11/2026): quando muda, a lista abre uma linha e o
   *  título do grupo; vazio, só a linha (o "Nova fórmula…" no fim). */
  group?: string
}

interface FormSelectProps<T extends FieldValues> {
  name: Path<T>
  label?: string
  labelSuffix?: React.ReactNode
  requiredMark?: boolean
  placeholder?: string
  options: SelectOption[]
  width?: string
  disabled?: boolean
  className?: string
  emptyMessage?: string
  additionalOnChange?: (value: string) => void
}

export function FormSelect<T extends FieldValues>({
  name,
  label,
  labelSuffix,
  requiredMark,
  placeholder = label,
  options,
  width = 'flex-[1_0_100px]',
  disabled,
  className,
  emptyMessage = 'Vazio',
  additionalOnChange,
}: FormSelectProps<T>) {
  const { control } = useFormContext()

  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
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
          <Select
            onValueChange={(value) => {
              field.onChange(value)
              additionalOnChange?.(value)
            }}
            value={field.value}
            disabled={disabled}
          >
            <FormControl>
              <SelectTrigger className={className}>
                <SelectValue placeholder={placeholder} />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              <SelectGroup>
                {options.length ? (
                  options.map((option) => (
                    <SelectItem
                      key={option.value}
                      value={option.value}
                      disabled={option.disabled}
                    >
                      {option.label}
                    </SelectItem>
                  ))
                ) : (
                  <SelectLabel className="text-gray-400 cursor-not-allowed">
                    {emptyMessage}
                  </SelectLabel>
                )}
              </SelectGroup>
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

interface SelectBasicProps {
  name: string
  label?: string
  // O (i) ao lado do rótulo (20/11/2026), no lugar de uma linha solta
  // embaixo do campo
  labelSuffix?: React.ReactNode
  requiredMark?: boolean
  placeholder?: string
  options: SelectOption[]
  disabled?: boolean
  className?: string
  emptyMessage?: string
  value?: string
  onChange?: (value: string) => void
  // Filtros compactos (24/11/2026): o rótulo fica só para o leitor de tela
  hideLabel?: boolean
}

export function SelectBasic({
  name,
  label,
  labelSuffix,
  requiredMark,
  hideLabel,
  placeholder = label,
  options,
  className = 'flex-[1_0_100px]',
  emptyMessage = 'Vazio',
  value,
  onChange,
  disabled,
}: SelectBasicProps) {
  return (
    <div className={cn('flex flex-col', className)}>
      {hideLabel || !label ? (
        label ? (
          <Label htmlFor={name} className="sr-only">
            {label}
          </Label>
        ) : null
      ) : labelSuffix ? (
        <div className="mb-2 flex items-center gap-1.5">
          <Label htmlFor={name} requiredMark={requiredMark}>
            {label}
          </Label>
          {labelSuffix}
        </div>
      ) : (
        <Label htmlFor={name} className="mb-2" requiredMark={requiredMark}>
          {label}
        </Label>
      )}
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger id={name}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectGroup>
          <SelectContent>
            {options.length ? (
              options.map((option, index) => {
                const startsGroup =
                  option.group !== undefined &&
                  option.group !== options[index - 1]?.group
                return (
                  <Fragment key={option.value}>
                    {startsGroup && index > 0 && <SelectSeparator />}
                    {startsGroup && option.group && (
                      <SelectLabel className="type-eyebrow pl-2 pt-2">
                        {option.group}
                      </SelectLabel>
                    )}
                    <SelectItem value={option.value} disabled={option.disabled}>
                      {option.label}
                    </SelectItem>
                  </Fragment>
                )
              })
            ) : (
              <SelectLabel className="text-gray-400 cursor-not-allowed">
                {emptyMessage}
              </SelectLabel>
            )}
          </SelectContent>
        </SelectGroup>
      </Select>
    </div>
  )
}
