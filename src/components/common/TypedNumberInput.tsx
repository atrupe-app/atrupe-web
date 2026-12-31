'use client'

// O campo de número digitado, no padrão do sistema (30/12/2026). Substitui
// o `<input type="number">` controlado por um número: com o navegador em
// português, digitar o ponto deixava o campo vazio por um instante, o estado
// virava 0 e o React reescrevia o campo sem o ponto, e "0.005" era gravado
// como 5. Aqui o que a pessoa digitou fica no campo, e o número sai de
// `parseTypedNumber`: vírgula ou ponto como decimal, ponto de milhar aceito.

import { useEffect, useRef, useState } from 'react'

import { Input } from '@/components/ui/input'

import { parseTypedNumber } from '@/lib/typed-number'

type Props = Omit<
  React.ComponentProps<typeof Input>,
  'value' | 'onChange' | 'type'
> & {
  value: number | null | undefined
  onValueChange: (value: number) => void
  /** O que o campo vazio vale (0 por padrão) */
  emptyValue?: number
}

// Com vírgula, sem separador de milhar: é o que a pessoa digitaria
const textOf = (value: number | null | undefined) =>
  value === null || value === undefined || Number.isNaN(value)
    ? ''
    : String(value).replace('.', ',')

export function TypedNumberInput({
  value,
  onValueChange,
  emptyValue = 0,
  ...props
}: Props) {
  const [text, setText] = useState(() => textOf(value))
  const [invalid, setInvalid] = useState(false)
  // O último número que este campo entregou: o valor que muda por fora (o
  // formulário que recarrega) é mostrado; o que veio daqui não mexe no texto
  const last = useRef(value ?? emptyValue)

  useEffect(() => {
    const next = value ?? emptyValue
    if (next === last.current) return
    last.current = next
    setText(textOf(value))
    setInvalid(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  return (
    <Input
      inputMode="decimal"
      autoComplete="off"
      {...props}
      type="text"
      value={text}
      aria-invalid={invalid || props['aria-invalid'] || undefined}
      onChange={(event) => {
        // Só algarismos, vírgula e ponto
        const typed = event.target.value.replace(/[^\d.,]/g, '')
        setText(typed)
        const parsed = parseTypedNumber(typed)
        // O que não é número ("1,2,3") fica no campo, marcado, e não muda o
        // valor: a pessoa conserta o que digitou
        if (parsed === null) return setInvalid(true)
        setInvalid(false)
        const next = parsed ?? emptyValue
        last.current = next
        onValueChange(next)
      }}
    />
  )
}
